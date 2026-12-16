import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { VOTE_LIMIT } from "../strategies/rules.ts";
import * as schema from "./db/schema.ts";
import { testDb } from "./db/test-db.ts";
import { withinLimit } from "./limits.ts";

const test = testDb();

// The tests' own connection takes one statement at a time, and calls that
// come at the same moment need one each.
const wide = test
  ? postgres(process.env.TEST_DATABASE_URL!, { max: 10, onnotice: () => {} })
  : undefined;

after(async () => {
  await wide?.end();
  await test?.close();
});

const LIMIT = { windowMs: 60_000, max: 30 };
const NOW = Date.parse("2026-12-12T12:00:00Z");

describe(
  "how fast one player may act",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;

    beforeEach(reset);

    /** The answers to so many calls, one after the other. */
    async function calls(key: string, count: number, now = NOW) {
      const answers: boolean[] = [];
      for (let index = 0; index < count; index++) {
        answers.push(await withinLimit(db, key, LIMIT, now + index));
      }
      return answers;
    }

    it("lets the first max through and stops the next", async () => {
      const answers = await calls("site|vote|ann", 31);

      assert.deepEqual(answers.slice(0, 30), Array(30).fill(true));
      assert.equal(answers[30], false);
    });

    it("opens again once the window has passed", async () => {
      await calls("site|vote|ann", 31);

      // Still shut at the window's last moment, open after it.
      assert.equal(
        await withinLimit(db, "site|vote|ann", LIMIT, NOW + 59_999),
        false,
      );
      assert.equal(
        await withinLimit(db, "site|vote|ann", LIMIT, NOW + 60_001),
        true,
      );
    });

    it("keeps players apart, and one player's votes from their edits", async () => {
      await calls("site|vote|ann", 31);

      assert.equal(await withinLimit(db, "site|vote|ben", LIMIT, NOW), true);
      assert.equal(await withinLimit(db, "site|edit|ann", LIMIT, NOW), true);
    });

    it("lets a page of votes through", async () => {
      for (let index = 0; index < 24; index++) {
        assert.equal(
          await withinLimit(db, "site|vote|ann", VOTE_LIMIT, NOW + index),
          true,
        );
      }
    });

    it("counts right when calls race", async () => {
      const many = drizzle(wide!, { schema });

      const answers = await Promise.all(
        Array.from({ length: 40 }, () =>
          withinLimit(many, "site|vote|ann", LIMIT, NOW),
        ),
      );

      assert.equal(answers.filter(Boolean).length, 30);
    });
  },
);
