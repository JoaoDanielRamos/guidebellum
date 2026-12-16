import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";

import { sql } from "drizzle-orm";

import {
  adminLog,
  messages,
  strategies,
  users,
  votes,
} from "../../../lib/server/db/schema.ts";
import { testDb } from "./test-db.ts";

const test = testDb();

/** The promise fails, and on the check or the key of that name. */
async function refused(query: PromiseLike<unknown>, name: string) {
  await assert.rejects(
    async () => {
      await query;
    },
    (error: Error) => {
      const said = `${error.message} ${(error.cause as Error)?.message ?? ""}`;
      assert.match(said, new RegExp(name));
      return true;
    },
  );
}

const player = (id: string, username: string | null) => ({
  id,
  name: username ?? id,
  email: `${id}@example.test`,
  username,
  displayUsername: username,
});

const strategy = (id: string, title: string) => ({
  id,
  authorId: "u1",
  title,
  code: "1AACKhUg",
  board: "1v1",
  patch: "Update 2.1",
});

describe(
  "what the database refuses",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset, close } = test!;

    after(close);

    beforeEach(async () => {
      await reset();
      await db.insert(users).values(player("u1", "raiden"));
    });

    it("keeps every table closed to any role but the site's", async () => {
      const open = await db.execute<{ relname: string }>(sql`
        select relname from pg_class
        where relnamespace = 'public'::regnamespace
          and relkind = 'r' and not relrowsecurity
      `);

      assert.deepEqual(
        open.map(({ relname }) => relname),
        [],
      );
    });

    it("keeps a username in lowercase", async () => {
      await refused(
        db.insert(users).values(player("u2", "Raiden")),
        "users_username_lowercase",
      );
    });

    it("lets a player have no username yet", async () => {
      await db.insert(users).values(player("u2", null));
    });

    it("gives one username to one player", async () => {
      await refused(
        db.insert(users).values(player("u2", "raiden")),
        "users_username_unique",
      );
    });

    it("wants a title of 3 to 80 characters", async () => {
      await refused(
        db.insert(strategies).values(strategy("s1", "ab")),
        "strategies_title_length",
      );
      await refused(
        db.insert(strategies).values(strategy("s1", "a".repeat(81))),
        "strategies_title_length",
      );
      await db.insert(strategies).values(strategy("s1", "abc"));
      await db.insert(strategies).values(strategy("s2", "a".repeat(80)));
    });

    it("starts a strategy at a score of 0, not hidden", async () => {
      const [saved] = await db
        .insert(strategies)
        .values(strategy("s1", "Marksman wall"))
        .returning();

      assert.equal(saved.score, 0);
      assert.equal(saved.hiddenAt, null);
      assert.ok(saved.createdAt instanceof Date);
    });

    it("counts a vote as one up or one down", async () => {
      await db.insert(strategies).values(strategy("s1", "Marksman wall"));
      const vote = { strategyId: "s1", userId: "u1" };

      await refused(
        db.insert(votes).values({ ...vote, value: 2 }),
        "votes_value",
      );
      await refused(
        db.insert(votes).values({ ...vote, value: 0 }),
        "votes_value",
      );
      await db.insert(votes).values({ ...vote, value: -1 });
    });

    it("takes one vote from a player on a strategy", async () => {
      await db.insert(strategies).values(strategy("s1", "Marksman wall"));
      const vote = { strategyId: "s1", userId: "u1", value: 1 };

      await db.insert(votes).values(vote);
      await refused(db.insert(votes).values(vote), "votes_pkey");
    });

    it("takes a player's strategies and votes away with the player", async () => {
      await db.insert(strategies).values(strategy("s1", "Marksman wall"));
      await db
        .insert(votes)
        .values({ strategyId: "s1", userId: "u1", value: 1 });
      await db.delete(users);

      assert.deepEqual(await db.select().from(strategies), []);
      assert.deepEqual(await db.select().from(votes), []);
    });

    const message = (id: string, more: object = {}) => ({
      id,
      email: "someone@example.test",
      topic: "other" as const,
      body: "Hello.",
      ...more,
    });

    it("takes a message about the badge or about something else", async () => {
      await db
        .insert(messages)
        .values([message("m1"), message("m2", { topic: "verified" })]);

      await refused(
        db.execute(sql`
          insert into messages (id, email, topic, body)
          values ('m3', 'someone@example.test', 'praise', 'Hello.')
        `),
        "messages_topic",
      );
    });

    it("wants a message of 1 to 2,000 characters", async () => {
      await db
        .insert(messages)
        .values([
          message("m1", { body: "a" }),
          message("m2", { body: "a".repeat(2000) }),
        ]);

      for (const body of ["", "a".repeat(2001)]) {
        await refused(
          db.insert(messages).values(message("m3", { body })),
          "messages_body_length",
        );
      }
    });

    it("keeps a message sent signed out, and takes a player's away with the player", async () => {
      await db
        .insert(messages)
        .values([message("m1"), message("m2", { userId: "u1" })]);
      await db.delete(users);

      const left = await db.select().from(messages);
      assert.deepEqual(
        left.map(({ id, userId, answeredAt }) => [id, userId, answeredAt]),
        [["m1", null, null]],
      );
    });

    it("numbers the admin log by itself, in the order it was written", async () => {
      await db.insert(adminLog).values([
        { action: "hide", target: "AbC123xYz0" },
        { action: "verify", target: "raiden" },
      ]);

      const rows = await db.select().from(adminLog).orderBy(adminLog.id);
      assert.deepEqual(
        rows.map(({ id, action, target }) => [id, action, target]),
        [
          [1, "hide", "AbC123xYz0"],
          [2, "verify", "raiden"],
        ],
      );
      await refused(
        db.execute(sql`
          insert into admin_log (id, action, target) values (9, 'hide', 'x')
        `),
        "non-DEFAULT value",
      );
    });
  },
);
