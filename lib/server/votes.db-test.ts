import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";

import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./db/schema.ts";
import { strategies, users, votes } from "./db/schema.ts";
import { testDb } from "./db/test-db.ts";
import { removeUser } from "./users.ts";
import { castVote, votesOf } from "./votes.ts";

const test = testDb();

// The tests' own connection takes one statement at a time, and votes that
// are cast at the same moment need one each.
const wide = test
  ? postgres(process.env.TEST_DATABASE_URL!, { max: 10, onnotice: () => {} })
  : undefined;

after(async () => {
  await wide?.end();
  await test?.close();
});

const LONG_AGO = new Date("2026-01-01T00:00:00Z");
const VOTERS = Array.from({ length: 10 }, (_, index) => `voter${index}`);

const player = (id: string) => ({
  id,
  name: id,
  email: `${id}@example.test`,
  username: id,
  displayUsername: id,
});

const row = (id: string, authorId: string, more: { hiddenAt?: Date } = {}) => ({
  id,
  authorId,
  title: `Strategy ${id}`,
  code: "1AACKhUg",
  board: "1v1",
  patch: "Update 2.1",
  createdAt: LONG_AGO,
  updatedAt: LONG_AGO,
  ...more,
});

const OPEN = "Strategy01";
const HIDDEN = "Strategy02";
const OTHER = "Strategy03";

describe(
  "votes",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;
    const many = drizzle(wide!, { schema });

    const stored = async (id: string) =>
      (await db.select().from(strategies).where(eq(strategies.id, id)))[0];
    const cast = (id: string) =>
      db.select().from(votes).where(eq(votes.strategyId, id));

    /** The score a strategy holds is the sum of the votes on it. */
    async function assertSums() {
      const off = await db.execute(sql`
        select s.id from strategies s
        where s.score <> coalesce(
          (select sum(value) from votes where strategy_id = s.id), 0
        )
      `);
      assert.deepEqual([...off], []);
    }

    beforeEach(async () => {
      await reset();
      await db.insert(users).values(["author", ...VOTERS].map(player));
      await db
        .insert(strategies)
        .values([
          row(OPEN, "author"),
          row(HIDDEN, "author", { hiddenAt: LONG_AGO }),
          row(OTHER, "voter0"),
        ]);
    });

    it("counts every vote of ten cast at the same moment", async () => {
      const scores = await Promise.all(
        VOTERS.map((voter) => castVote(many, OPEN, voter, 1)),
      );

      // Each was counted after the one before it, so each saw one more.
      assert.deepEqual(
        scores.toSorted((a, b) => a! - b!),
        [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      );
      assert.equal((await stored(OPEN)).score, 10);
      assert.equal((await cast(OPEN)).length, 10);
      await assertSums();
    });

    it("changes a vote, and takes one back", async () => {
      for (const voter of VOTERS) await castVote(db, OPEN, voter, 1);

      assert.equal(await castVote(db, OPEN, "voter3", -1), 8);
      assert.equal(await castVote(db, OPEN, "voter4", 0), 7);
      // Taking back what is not there changes nothing.
      assert.equal(await castVote(db, OPEN, "voter4", 0), 7);

      assert.equal((await stored(OPEN)).score, 7);
      assert.equal((await cast(OPEN)).length, 9);
      await assertSums();
    });

    it("keeps one vote of a player who presses twice at once", async () => {
      await Promise.all([
        castVote(many, OPEN, "voter0", 1),
        castVote(many, OPEN, "voter0", 1),
      ]);

      assert.equal((await stored(OPEN)).score, 1);
      assert.equal((await cast(OPEN)).length, 1);
      await assertSums();
    });

    it("takes no vote from a strategy's own author", async () => {
      await castVote(db, OPEN, "voter0", 1);

      assert.equal(await castVote(db, OPEN, "author", 1), null);
      assert.equal(await castVote(db, OPEN, "author", -1), null);
      assert.equal(await castVote(db, OPEN, "author", 0), null);

      assert.equal((await stored(OPEN)).score, 1);
      assert.equal((await cast(OPEN)).length, 1);
      await assertSums();
    });

    it("takes no vote on a strategy that is hidden or not there", async () => {
      assert.equal(await castVote(db, HIDDEN, "voter0", 1), null);
      assert.equal(await castVote(db, "Strategy99", "voter0", 1), null);

      assert.equal((await stored(HIDDEN)).score, 0);
      assert.deepEqual(await db.select().from(votes), []);
      await assertSums();
    });

    it("keeps the sum right when a voter leaves as they vote", async () => {
      for (const voter of VOTERS) await castVote(db, OPEN, voter, 1);

      // Whichever comes first, the other waits for it and neither fails.
      const answers = await Promise.all(
        VOTERS.flatMap((voter) => [
          castVote(many, OPEN, voter, -1),
          removeUser(many, voter),
        ]),
      );

      assert.equal(answers.length, 20);
      assert.equal((await stored(OPEN)).score, 0);
      assert.deepEqual(await cast(OPEN), []);
      assert.equal(await castVote(db, OPEN, "voter0", 1), null);
      await assertSums();
    });

    it("leaves the strategy's own times as they were", async () => {
      await castVote(db, OPEN, "voter0", 1);

      const { createdAt, updatedAt } = await stored(OPEN);
      assert.deepEqual([createdAt, updatedAt], [LONG_AGO, LONG_AGO]);
    });

    it("tells a player how they voted, and which strategies are theirs", async () => {
      await castVote(db, OPEN, "voter0", 1);
      await castVote(db, OPEN, "voter1", -1);

      assert.deepEqual(await votesOf(db, "voter0", [OPEN, HIDDEN, OTHER]), {
        [OPEN]: 1,
        [OTHER]: "own",
      });
      assert.deepEqual(await votesOf(db, "voter1", [OPEN, OTHER]), {
        [OPEN]: -1,
      });
      assert.deepEqual(await votesOf(db, "voter2", [OPEN, OTHER]), {});
      assert.deepEqual(await votesOf(db, "voter0", [OTHER]), {
        [OTHER]: "own",
      });
      assert.deepEqual(await votesOf(db, "voter0", []), {});
    });
  },
);
