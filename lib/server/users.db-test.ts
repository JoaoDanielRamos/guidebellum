import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";

import { eq } from "drizzle-orm";

import { accounts, sessions, strategies, users, votes } from "./db/schema.ts";
import { testDb } from "./db/test-db.ts";
import {
  claimUsername,
  removeUser,
  strategyCount,
  suggestedUsername,
} from "./users.ts";

const test = testDb();

// One connection for the file, let go of when all of it has run.
after(() => test?.close());

const player = (id: string, name: string) => ({
  id,
  name,
  email: `${id}@example.test`,
  username: name.toLowerCase(),
  displayUsername: name,
});

const strategy = (
  id: string,
  authorId: string,
  more: { basedOnId?: string; score?: number } = {},
) => ({
  id,
  authorId,
  title: `Strategy ${id}`,
  code: "1AACKhUg",
  board: "1v1",
  patch: "Update 2.1",
  ...more,
});

describe(
  "deleting an account",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;

    // Alpha owns s1. Bravo owns s2, a copy of s1. Charlie owns s3. Bravo and
    // Charlie voted s1 up, Alpha voted s2 down, Bravo voted s3 up.
    beforeEach(async () => {
      await reset();
      await db
        .insert(users)
        .values([
          player("a", "Alpha"),
          player("b", "Bravo"),
          player("c", "Charlie"),
        ]);
      await db.insert(strategies).values(strategy("s1", "a", { score: 2 }));
      await db
        .insert(strategies)
        .values([
          strategy("s2", "b", { basedOnId: "s1", score: -1 }),
          strategy("s3", "c", { score: 1 }),
        ]);
      await db.insert(votes).values([
        { strategyId: "s1", userId: "b", value: 1 },
        { strategyId: "s1", userId: "c", value: 1 },
        { strategyId: "s2", userId: "a", value: -1 },
        { strategyId: "s3", userId: "b", value: 1 },
      ]);
      await db.insert(sessions).values({
        id: "session-a",
        token: "token-a",
        userId: "a",
        expiresAt: new Date(Date.now() + 60_000),
      });
      await db.insert(accounts).values({
        id: "account-a",
        accountId: "a",
        providerId: "credential",
        userId: "a",
      });
    });

    it("takes the account with its sign-ins, strategies and votes", async () => {
      await removeUser(db, "a");

      assert.deepEqual(
        await db.select().from(users).where(eq(users.id, "a")),
        [],
      );
      assert.deepEqual(await db.select().from(sessions), []);
      assert.deepEqual(await db.select().from(accounts), []);
      assert.deepEqual(
        await db.select().from(strategies).where(eq(strategies.id, "s1")),
        [],
      );
      assert.deepEqual(
        await db.select().from(votes).where(eq(votes.userId, "a")),
        [],
      );
      assert.deepEqual(
        await db.select().from(votes).where(eq(votes.strategyId, "s1")),
        [],
      );
    });

    it("leaves a copy standing on its own, with its score put right", async () => {
      await removeUser(db, "a");

      const [copy] = await db
        .select({ basedOnId: strategies.basedOnId, score: strategies.score })
        .from(strategies)
        .where(eq(strategies.id, "s2"));

      assert.deepEqual(copy, { basedOnId: null, score: 0 });
    });

    it("says what it removed and which strategies it touched", async () => {
      assert.deepEqual(await removeUser(db, "a"), {
        username: "Alpha",
        strategyIds: ["s1"],
        repairedIds: ["s2"],
        copyIds: ["s2"],
      });
    });

    it("tells a copy it did not vote on from a strategy it voted on", async () => {
      // Charlie copies s1 too, and nobody votes on the copy. Alpha votes on
      // s3, which is no copy of anything.
      await db
        .insert(strategies)
        .values(strategy("s4", "c", { basedOnId: "s1" }));
      await db
        .insert(votes)
        .values({ strategyId: "s3", userId: "a", value: 1 });
      await db
        .update(strategies)
        .set({ score: 2 })
        .where(eq(strategies.id, "s3"));

      const removed = await removeUser(db, "a");

      assert.deepEqual(removed?.repairedIds.toSorted(), ["s2", "s3"]);
      assert.deepEqual(removed?.copyIds.toSorted(), ["s2", "s4"]);

      const [voted] = await db
        .select({ score: strategies.score })
        .from(strategies)
        .where(eq(strategies.id, "s3"));
      assert.equal(voted.score, 1);
    });

    it("leaves everyone else as they were", async () => {
      const before = await db
        .select()
        .from(strategies)
        .where(eq(strategies.id, "s3"));

      await removeUser(db, "a");

      assert.deepEqual(
        (await db.select({ id: users.id }).from(users))
          .map(({ id }) => id)
          .sort(),
        ["b", "c"],
      );
      assert.deepEqual(
        await db.select().from(strategies).where(eq(strategies.id, "s3")),
        before,
      );
      assert.equal((await db.select().from(votes)).length, 1);
    });

    it("does not count a repaired score as an edit", async () => {
      const [before] = await db
        .select({ updatedAt: strategies.updatedAt })
        .from(strategies)
        .where(eq(strategies.id, "s2"));

      await removeUser(db, "a");

      const [after] = await db
        .select({ updatedAt: strategies.updatedAt })
        .from(strategies)
        .where(eq(strategies.id, "s2"));
      assert.deepEqual(after.updatedAt, before.updatedAt);
    });

    it("does nothing for an account that is not there", async () => {
      assert.equal(await removeUser(db, "nobody"), undefined);
      assert.equal((await db.select().from(users)).length, 3);
    });

    it("counts a player's strategies", async () => {
      assert.equal(await strategyCount(db, "a"), 1);
      assert.equal(await strategyCount(db, "nobody"), 0);
    });
  },
);

describe(
  "picking a username",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;

    /** Someone who came in through a service, by the name they have there. */
    const arrival = (id: string, name: string) => ({
      id,
      name,
      email: `${id}@example.test`,
    });

    const row = async (id: string) =>
      (await db.select().from(users).where(eq(users.id, id)))[0];

    beforeEach(async () => {
      await reset();
      await db.insert(users).values(player("a", "Alpha"));
    });

    it("sets the name in lowercase and as it was typed", async () => {
      await db.insert(users).values(arrival("n", "Some Name There"));

      assert.equal(await claimUsername(db, "n", "VoidWalker"), "set");

      const { username, displayUsername, name } = await row("n");
      assert.deepEqual(
        [username, displayUsername, name],
        ["voidwalker", "VoidWalker", "VoidWalker"],
      );
    });

    it("refuses a name someone has, whatever the capitals", async () => {
      await db.insert(users).values(arrival("n", ""));

      assert.equal(await claimUsername(db, "n", "ALPHA"), "taken");
      assert.equal((await row("n")).username, null);
    });

    it("sets a name once and never again", async () => {
      assert.equal(await claimUsername(db, "a", "Another"), "named");
      assert.equal((await row("a")).displayUsername, "Alpha");
      // Nor does it take the name from whoever might want it.
      assert.equal(
        (await db.select().from(users).where(eq(users.username, "another")))
          .length,
        0,
      );
    });

    it("suggests the name from the service when it would do", async () => {
      await db
        .insert(users)
        .values([
          arrival("fits", "VoidWalker"),
          arrival("spaces", "Void Walker"),
          arrival("taken", "alpha"),
          arrival("reserved", "Admin"),
          arrival("none", ""),
        ]);

      assert.equal(await suggestedUsername(db, "fits"), "VoidWalker");
      assert.equal(await suggestedUsername(db, "spaces"), undefined);
      assert.equal(await suggestedUsername(db, "taken"), undefined);
      assert.equal(await suggestedUsername(db, "reserved"), undefined);
      assert.equal(await suggestedUsername(db, "none"), undefined);
      // Whoever has a username is suggested nothing.
      assert.equal(await suggestedUsername(db, "a"), undefined);
    });
  },
);
