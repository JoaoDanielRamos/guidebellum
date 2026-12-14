import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./db/schema.ts";
import { messages, users } from "./db/schema.ts";
import { testDb } from "./db/test-db.ts";
import {
  deleteMessageRow,
  insertMessage,
  listMessages,
  markAnswered,
  messageToAnswer,
  recentCount,
} from "./messages.ts";

const test = testDb();

// The tests' own connection takes one statement at a time, and messages
// sent at the same moment need one each.
const wide = test
  ? postgres(process.env.TEST_DATABASE_URL!, { max: 10, onnotice: () => {} })
  : undefined;

after(async () => {
  await wide?.end();
  await test?.close();
});

const HOUR = 60 * 60 * 1000;

const player = (id: string, name: string, more: object = {}) => ({
  id,
  name,
  email: `${id}@example.test`,
  username: name.toLowerCase(),
  displayUsername: name,
  ...more,
});

const from = (userId: string | null, more: object = {}) => ({
  userId,
  email: userId ? `${userId}@example.test` : "visitor@example.test",
  topic: "other" as const,
  body: "Hello.",
  ...more,
});

describe(
  "messages",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;
    const many = drizzle(wide!, { schema });

    const all = () => db.select().from(messages);
    /** What came of sending a message: stored, or which cap refused it. */
    const send = async (...sent: Parameters<typeof insertMessage>) => {
      const answer = await insertMessage(...sent);
      return "id" in answer ? "stored" : answer.refused;
    };
    /** Moves every message so far back in time. */
    const age = (by: number) =>
      db.update(messages).set({ createdAt: new Date(Date.now() - by) });

    beforeEach(async () => {
      await reset();
      await db.insert(users).values([
        // Alpha's address is confirmed. Bravo's is not.
        player("a", "Alpha", { verifiedAt: new Date(), emailVerified: true }),
        player("b", "Bravo"),
      ]);
    });

    it("stores a message under an id of its own", async () => {
      const sent = await insertMessage(db, from("a", { topic: "verified" }));

      assert.ok("id" in sent);
      assert.match(sent.id, /^[A-Za-z0-9]{10}$/);
      assert.equal(sent.notify, true);
      const [stored] = await all();
      assert.deepEqual(
        {
          id: stored.id,
          userId: stored.userId,
          email: stored.email,
          topic: stored.topic,
          body: stored.body,
          answeredAt: stored.answeredAt,
        },
        {
          id: sent.id,
          userId: "a",
          email: "a@example.test",
          topic: "verified",
          body: "Hello.",
          answeredAt: null,
        },
      );
    });

    it("takes three messages an hour from a player, and no fourth", async () => {
      for (let sent = 0; sent < 3; sent += 1) {
        assert.equal(await send(db, from("a")), "stored");
      }

      assert.equal(await send(db, from("a")), "sender");
      assert.equal(await recentCount(db, { userId: "a" }), 3);
      // Another player's are their own.
      assert.equal(await send(db, from("b")), "stored");
      assert.equal((await all()).length, 4);

      // An hour on, the first three no longer count.
      await age(HOUR + 1000);
      assert.equal(await recentCount(db, { userId: "a" }), 0);
      assert.equal(await send(db, from("a")), "stored");
    });

    it("takes three an hour from an address, whatever its capitals", async () => {
      for (const email of [
        "v@example.test",
        "V@Example.test",
        "v@EXAMPLE.TEST",
      ]) {
        assert.equal(await send(db, from(null, { email })), "stored");
      }

      assert.equal(
        await send(db, from(null, { email: "v@example.test" })),
        "sender",
      );
      assert.equal(await recentCount(db, { email: "V@example.test" }), 3);
      assert.equal(
        await send(db, from(null, { email: "w@example.test" })),
        "stored",
      );
      // A player with that address is counted as the player.
      await db
        .update(users)
        .set({ email: "v@example.test" })
        .where(eq(users.id, "b"));
      assert.equal(
        await send(db, from("b", { email: "v@example.test" })),
        "stored",
      );
    });

    it("lets no more through when several come at the same moment", async () => {
      const sent = await Promise.all([
        ...Array.from({ length: 6 }, () => insertMessage(many, from("a"))),
        ...Array.from({ length: 6 }, () => insertMessage(many, from(null))),
      ]);

      assert.equal(sent.filter((answer) => "id" in answer).length, 6);
      assert.equal(await recentCount(db, { userId: "a" }), 3);
      assert.equal(await recentCount(db, { email: "visitor@example.test" }), 3);
    });

    it("takes only so many an hour from visitors who are not signed in", async () => {
      const limits = { signedOutCap: 2 };
      const visitor = (at: number) =>
        from(null, { email: `v${at}@example.test` });

      assert.equal(await send(db, visitor(1), limits), "stored");
      assert.equal(await send(db, visitor(2), limits), "stored");
      assert.equal(await send(db, visitor(3), limits), "visitors");
      // A signed-in player is not held by it.
      assert.equal(await send(db, from("a"), limits), "stored");

      await age(HOUR + 1000);
      assert.equal(await send(db, visitor(3), limits), "stored");
    });

    it("says when the day has had its notices", async () => {
      const limits = { noticeCap: 2 };
      const notify = async (userId: string | null) => {
        const sent = await insertMessage(db, from(userId), limits);
        return "id" in sent && sent.notify;
      };

      assert.equal(await notify("a"), true);
      assert.equal(await notify(null), true);
      assert.equal(await notify("b"), false);

      await age(24 * HOUR + 1000);
      assert.equal(await notify("b"), true);
    });

    it("lists badge requests first, then the newest first, with no address in full", async () => {
      const at = (hours: number) => new Date(Date.UTC(2026, 11, 1, hours));
      await db.insert(messages).values([
        {
          id: "m1",
          ...from(null, { email: "kestrel@proton.test" }),
          createdAt: at(1),
        },
        { id: "m2", ...from("b", { topic: "verified" }), createdAt: at(2) },
        { id: "m3", ...from("a"), createdAt: at(3), answeredAt: at(4) },
        {
          id: "m4",
          ...from("a", { topic: "verified", body: "It is me." }),
          createdAt: at(5),
        },
      ]);

      const listed = await listMessages(db);
      assert.deepEqual(
        listed.map(({ id }) => id),
        ["m4", "m2", "m3", "m1"],
      );
      assert.deepEqual(listed[0], {
        id: "m4",
        topic: "verified",
        body: "It is me.",
        createdAt: "2026-12-01T05:00:00.000Z",
        answeredAt: null,
        email: "a•••@example.test",
        proven: true,
        sender: { username: "alpha", displayUsername: "Alpha", verified: true },
      });
      // Bravo never confirmed theirs, and a visitor's is only what they typed.
      assert.deepEqual(
        listed.map(({ proven }) => proven),
        [true, false, true, false],
      );
      assert.deepEqual(
        [listed[2].answeredAt, listed[3].email, listed[3].sender],
        ["2026-12-01T04:00:00.000Z", "k•••@proton.test", null],
      );
      assert.equal(JSON.stringify(listed).includes("kestrel"), false);
    });

    it("marks a message answered, and deletes one, and says whether it was there", async () => {
      await db.insert(messages).values([{ id: "m1", ...from("a") }]);

      assert.equal(await markAnswered(db, "nothing"), false);
      assert.equal(await markAnswered(db, "m1"), true);
      assert.ok((await all())[0].answeredAt instanceof Date);

      assert.equal(await deleteMessageRow(db, "nothing"), false);
      assert.equal(await deleteMessageRow(db, "m1"), true);
      assert.deepEqual(await all(), []);
    });

    it("hands a message over to be answered, with where the answer goes", async () => {
      await db.insert(messages).values([
        { id: "m1", ...from("a", { topic: "verified", body: "It is me." }) },
        { id: "m2", ...from(null, { email: "Kestrel@proton.test" }) },
      ]);

      assert.deepEqual(await messageToAnswer(db, "m1"), {
        email: "a@example.test",
        topic: "verified",
        body: "It is me.",
        username: "Alpha",
        proven: true,
      });
      const visitor = await messageToAnswer(db, "m2");
      assert.deepEqual(
        [visitor?.email, visitor?.username, visitor?.proven],
        ["Kestrel@proton.test", null, false],
      );
      assert.equal(await messageToAnswer(db, "nothing"), undefined);
    });

    it("takes an address as the sender's own only when their account confirmed it", async () => {
      await db.insert(messages).values([
        // Signed in, with an address nobody confirmed.
        { id: "m1", ...from("b") },
        // Signed in, answered at another address than the account's.
        { id: "m2", ...from("a", { email: "someone@else.test" }) },
        // The account's own, in other capitals.
        { id: "m3", ...from("a", { email: "A@Example.Test" }) },
      ]);

      assert.deepEqual(
        await Promise.all(
          ["m1", "m2", "m3"].map(
            async (id) => (await messageToAnswer(db, id))?.proven,
          ),
        ),
        [false, false, true],
      );
    });
  },
);
