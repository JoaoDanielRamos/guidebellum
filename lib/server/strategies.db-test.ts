import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";

import { eq, sql } from "drizzle-orm";

import { readFileSync } from "node:fs";

import type { CodeTables } from "../board/code.ts";
import { EVERY_PART } from "../board/every-part.ts";
import { PAGE_SIZE, type ListQuery } from "../strategies/rules.ts";
import { strategies, users } from "./db/schema.ts";
import { testDb } from "./db/test-db.ts";
import {
  countRecent,
  deleteOwnStrategy,
  deleteStrategyRow,
  findStrategy,
  getStrategyPage,
  hideStrategy,
  insertStrategy,
  isLive,
  listStrategies,
  saveWhole,
  scoresOf,
  strategyForEditingRow,
  updateBoard,
  updateTitleAndDescription,
} from "./strategies.ts";
import { getPlayer } from "./users.ts";
import { castVote, votesOf } from "./votes.ts";

const test = testDb();

// One connection for the file, let go of when all of it has run.
after(() => test?.close());

/** What a board's code stands for, as the site reads it. */
const tables: CodeTables = JSON.parse(
  readFileSync("data/board-codes.json", "utf8"),
);

const HOUR = 60 * 60 * 1000;
const LONG_AGO = new Date("2026-01-01T00:00:00Z");

const player = (
  id: string,
  name: string,
  more: { verifiedAt?: Date } = {},
) => ({
  id,
  name,
  email: `${id}@example.test`,
  username: name.toLowerCase(),
  displayUsername: name,
  ...more,
});

/**
 * What a publish hands over, once its title, description and board were
 * checked.
 */
const wall = (
  authorId: string,
  more: { title?: string; basedOnId?: string } = {},
) => ({
  authorId,
  title: "Fortress wall",
  description: null,
  code: "1AACKhUg",
  board: "1v1",
  gameUpdate: "Update 2.1",
  basedOnId: null,
  ...more,
});

/** A row put in by hand, to give it an age or to hide it. */
const row = (
  id: string,
  authorId: string,
  more: { createdAt?: Date; updatedAt?: Date; hiddenAt?: Date } = {},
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
  "strategies",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;

    const stored = async (id: string) =>
      (await db.select().from(strategies).where(eq(strategies.id, id)))[0];
    const all = () => db.select().from(strategies);

    beforeEach(async () => {
      await reset();
      await db
        .insert(users)
        .values([
          player("a", "Alpha", { verifiedAt: LONG_AGO }),
          player("b", "Bravo"),
        ]);
    });

    it("stores a new strategy under an id of its own", async () => {
      const id = await insertStrategy(
        db,
        wall("a", { title: "Fortress wall" }),
      );

      assert.match(id!, /^[A-Za-z0-9]{10}$/);
      const made = await stored(id!);
      assert.deepEqual(
        {
          authorId: made.authorId,
          title: made.title,
          description: made.description,
          code: made.code,
          board: made.board,
          patch: made.patch,
          score: made.score,
          basedOnId: made.basedOnId,
          hiddenAt: made.hiddenAt,
        },
        {
          authorId: "a",
          title: "Fortress wall",
          description: null,
          code: "1AACKhUg",
          board: "1v1",
          patch: "Update 2.1",
          score: 0,
          basedOnId: null,
          hiddenAt: null,
        },
      );

      assert.equal(await countRecent(db, "a"), 1);
      assert.equal(await countRecent(db, "b"), 0);
    });

    it("counts a player's strategies of the last 24 hours", async () => {
      const now = Date.now();
      await db.insert(strategies).values([
        ...Array.from({ length: 20 }, (_, at) =>
          // From this moment back to just short of a day ago.
          row(`recent${at}`, "a", {
            createdAt: new Date(now - (at * 23.9 * HOUR) / 19),
          }),
        ),
        row("older", "a", { createdAt: new Date(now - 25 * HOUR) }),
        row("theirs", "b"),
      ]);

      assert.equal(await countRecent(db, "a"), 20);
      assert.equal(await countRecent(db, "b"), 1);
    });

    it("stores no more than the cap allows in a day", async () => {
      const now = Date.now();
      await db
        .insert(strategies)
        .values([
          ...Array.from({ length: 19 }, (_, at) =>
            row(`recent${at}`, "a", { createdAt: new Date(now - at * HOUR) }),
          ),
          row("older", "a", { createdAt: new Date(now - 25 * HOUR) }),
        ]);

      // The twentieth of the day goes in, the one after it does not.
      const twentieth = await insertStrategy(db, wall("a"), { cap: 20 });
      assert.match(twentieth!, /^[A-Za-z0-9]{10}$/);
      assert.equal(await insertStrategy(db, wall("a"), { cap: 20 }), undefined);
      assert.equal((await all()).length, 21);

      // Someone else's day is their own.
      assert.notEqual(
        await insertStrategy(db, wall("b"), { cap: 20 }),
        undefined,
      );
    });

    it("draws another id when one is taken", async () => {
      await db.insert(strategies).values(row("TakenTaken", "b"));

      const ids = ["TakenTaken", "TakenTaken", "FreshFresh"];
      const id = await insertStrategy(db, wall("a"), {
        makeId: () => ids.shift()!,
      });

      assert.equal(id, "FreshFresh");
      assert.equal((await stored("TakenTaken")).authorId, "b");
      assert.equal((await stored("TakenTaken")).title, "Strategy TakenTaken");
      assert.equal((await stored("FreshFresh")).authorId, "a");

      // A source of ids that only repeats itself is given up on.
      await assert.rejects(
        insertStrategy(db, wall("a"), { makeId: () => "TakenTaken" }),
      );
      assert.equal((await all()).length, 2);
    });

    it("lets the author change the title and description, and nobody else", async () => {
      await db
        .insert(strategies)
        .values(row("s1", "a", { createdAt: LONG_AGO, updatedAt: LONG_AGO }));
      const checked = { title: "Hold the line", description: "Two walls." };

      assert.equal(
        await updateTitleAndDescription(db, "s1", "b", checked),
        false,
      );
      assert.equal((await stored("s1")).title, "Strategy s1");
      assert.equal(
        await updateTitleAndDescription(db, "nobody", "a", checked),
        false,
      );

      assert.equal(
        await updateTitleAndDescription(db, "s1", "a", checked),
        true,
      );
      const changed = await stored("s1");
      assert.equal(changed.title, "Hold the line");
      assert.equal(changed.description, "Two walls.");
      assert.ok(changed.updatedAt > LONG_AGO);
      assert.deepEqual(changed.createdAt, LONG_AGO);

      // An emptied description is none.
      await updateTitleAndDescription(db, "s1", "a", {
        title: "Hold",
        description: null,
      });
      assert.equal((await stored("s1")).description, null);
    });

    it("saves the board, the title and the description of a strategy together", async () => {
      await db
        .insert(strategies)
        .values(row("s1", "a", { createdAt: LONG_AGO, updatedAt: LONG_AGO }));

      const saved = await saveWhole(
        db,
        "s1",
        "a",
        {
          title: "  Hold the line ",
          description: "Two walls.\nThen the giants.",
          // The same board can be sent as more than one text.
          code: EVERY_PART + "AAAA",
        },
        tables,
      );

      assert.equal(saved, true);
      const changed = await stored("s1");
      assert.equal(changed.title, "Hold the line");
      assert.equal(changed.description, "Two walls.\nThen the giants.");
      assert.equal(changed.code, EVERY_PART);
      assert.notEqual(changed.board, "");
      assert.equal(changed.patch, "Update 2.1");
      assert.ok(changed.updatedAt > LONG_AGO);
      assert.deepEqual(changed.createdAt, LONG_AGO);
    });

    it("saves none of the board, the title and the description when one is refused", async () => {
      await db
        .insert(strategies)
        .values(row("s1", "a", { createdAt: LONG_AGO, updatedAt: LONG_AGO }));
      const good = {
        title: "Hold the line",
        description: "",
        code: EVERY_PART,
      };
      const untouched = async () => {
        const kept = await stored("s1");
        assert.equal(kept.title, "Strategy s1");
        assert.equal(kept.description, null);
        assert.equal(kept.code, "1AACKhUg");
        assert.equal(kept.board, "1v1");
        assert.deepEqual(kept.updatedAt, LONG_AGO);
      };

      // A title or a description that will not do, with a board that would.
      assert.deepEqual(
        await saveWhole(db, "s1", "a", { ...good, title: "ab" }, tables),
        { message: "3 to 80 characters.", field: "title" },
      );
      await untouched();
      assert.deepEqual(
        await saveWhole(
          db,
          "s1",
          "a",
          { ...good, description: "x".repeat(2001) },
          tables,
        ),
        { message: "Up to 2,000 characters.", field: "description" },
      );
      await untouched();

      // A board that will not do, with a title and a description that would.
      assert.deepEqual(
        await saveWhole(
          db,
          "s1",
          "a",
          { ...good, code: "not a board" },
          tables,
        ),
        { message: "That board could not be read." },
      );
      await untouched();
    });

    it("saves nothing to a strategy that is someone else's, hidden or gone", async () => {
      await db
        .insert(strategies)
        .values([
          row("s1", "a", { createdAt: LONG_AGO, updatedAt: LONG_AGO }),
          row("hidden", "a", { hiddenAt: LONG_AGO, updatedAt: LONG_AGO }),
        ]);
      const sent = {
        title: "Hold the line",
        description: "",
        code: EVERY_PART,
      };

      assert.equal(await saveWhole(db, "s1", "b", sent, tables), false);
      assert.equal(await saveWhole(db, "hidden", "a", sent, tables), false);
      assert.equal(await saveWhole(db, "nobody", "a", sent, tables), false);

      for (const id of ["s1", "hidden"]) {
        const kept = await stored(id);
        assert.equal(kept.title, `Strategy ${id}`);
        assert.equal(kept.code, "1AACKhUg");
        assert.deepEqual(kept.updatedAt, LONG_AGO);
      }
    });

    it("lets the author change the board, which keeps its update", async () => {
      await db
        .insert(strategies)
        .values(row("s1", "a", { createdAt: LONG_AGO, updatedAt: LONG_AGO }));

      assert.equal(await updateBoard(db, "s1", "b", "1AACKhUh", "2v2"), false);
      assert.equal((await stored("s1")).code, "1AACKhUg");

      assert.equal(await updateBoard(db, "s1", "a", "1AACKhUh", "2v2"), true);
      const changed = await stored("s1");
      assert.equal(changed.code, "1AACKhUh");
      assert.equal(changed.board, "2v2");
      assert.equal(changed.patch, "Update 2.1");
      assert.equal(changed.title, "Strategy s1");
      assert.ok(changed.updatedAt > LONG_AGO);
      assert.deepEqual(changed.createdAt, LONG_AGO);
    });

    it("deletes a strategy for its author only", async () => {
      await db.insert(strategies).values([row("s1", "a"), row("s2", "a")]);

      assert.equal(await deleteOwnStrategy(db, "s1", "b"), false);
      assert.equal(await deleteOwnStrategy(db, "nobody", "a"), false);
      assert.equal((await all()).length, 2);

      assert.equal(await deleteOwnStrategy(db, "s1", "a"), true);
      assert.deepEqual(
        (await all()).map(({ id }) => id),
        ["s2"],
      );
    });

    it("leaves a copy standing on its own when the original goes", async () => {
      const original = await insertStrategy(db, wall("a"));
      const copy = await insertStrategy(
        db,
        wall("b", { title: "My wall", basedOnId: original! }),
      );
      assert.equal((await stored(copy!)).basedOnId, original);

      assert.equal(await deleteOwnStrategy(db, original!, "a"), true);

      const left = await stored(copy!);
      assert.equal(left.basedOnId, null);
      assert.equal(left.title, "My wall");
    });

    it("counts a hidden strategy, and one that is not there, as not live", async () => {
      await db
        .insert(strategies)
        .values([
          row("shown", "a"),
          row("hidden", "a", { hiddenAt: LONG_AGO }),
        ]);

      assert.equal(await isLive(db, "shown"), true);
      assert.equal(await isLive(db, "hidden"), false);
      assert.equal(await isLive(db, "nobody"), false);
    });

    it("says whose a strategy is, for the planner, and nothing private", async () => {
      await db
        .insert(strategies)
        .values([
          row("s1", "a"),
          row("s2", "b"),
          row("hidden", "a", { hiddenAt: LONG_AGO }),
        ]);

      assert.deepEqual(await strategyForEditingRow(db, "s1"), {
        title: "Strategy s1",
        description: null,
        code: "1AACKhUg",
        gameUpdate: "Update 2.1",
        authorId: "a",
        author: { username: "alpha", displayUsername: "Alpha", verified: true },
      });
      assert.deepEqual((await strategyForEditingRow(db, "s2"))?.author, {
        username: "bravo",
        displayUsername: "Bravo",
        verified: false,
      });

      assert.equal(await strategyForEditingRow(db, "hidden"), null);
      assert.equal(await strategyForEditingRow(db, "nobody"), null);
    });

    it("reads a strategy for its page, with its author and nothing private", async () => {
      await db.insert(strategies).values({
        ...row("s1", "a", {
          createdAt: new Date("2026-12-01T10:00:00.250Z"),
          updatedAt: new Date("2026-12-03T08:30:00Z"),
        }),
        description: "Hold the middle.\n\nThen push.",
        score: 7,
      });

      assert.deepEqual(await getStrategyPage(db, "s1"), {
        id: "s1",
        title: "Strategy s1",
        description: "Hold the middle.\n\nThen push.",
        author: { username: "alpha", displayUsername: "Alpha", verified: true },
        board: "1v1",
        gameUpdate: "Update 2.1",
        score: 7,
        createdAt: "2026-12-01T10:00:00.250Z",
        updatedAt: "2026-12-03T08:30:00.000Z",
        code: "1AACKhUg",
        basedOn: null,
      });
    });

    it("names the strategy a copy came from while that one can be seen", async () => {
      await db.insert(strategies).values([row("orig", "a")]);
      await db
        .insert(strategies)
        .values([{ ...row("copy", "b"), basedOnId: "orig" }]);

      assert.deepEqual((await getStrategyPage(db, "copy"))?.basedOn, {
        id: "orig",
        title: "Strategy orig",
        author: { username: "alpha", displayUsername: "Alpha", verified: true },
      });

      await db
        .update(strategies)
        .set({ hiddenAt: LONG_AGO })
        .where(eq(strategies.id, "orig"));

      const copy = await getStrategyPage(db, "copy");
      assert.equal(copy?.basedOn, null);
      assert.equal(copy?.title, "Strategy copy");
    });

    it("has no page for a hidden strategy, or for one that is not there", async () => {
      await db
        .insert(strategies)
        .values([row("hidden", "a", { hiddenAt: LONG_AGO })]);

      assert.equal(await getStrategyPage(db, "hidden"), null);
      assert.equal(await getStrategyPage(db, "nobody"), null);
    });

    it("reads the scores of the strategies that can be seen", async () => {
      await db
        .insert(strategies)
        .values([
          { ...row("up", "a"), score: 12 },
          { ...row("down", "b"), score: -3 },
          { ...row("none", "b") },
          { ...row("hidden", "a", { hiddenAt: LONG_AGO }), score: 40 },
        ]);

      assert.deepEqual(
        await scoresOf(db, ["up", "down", "none", "hidden", "nobody"]),
        { up: 12, down: -3, none: 0 },
      );
      assert.deepEqual(await scoresOf(db, ["up"]), { up: 12 });
      assert.deepEqual(await scoresOf(db, []), {});
    });

    const NOON = Date.parse("2026-12-05T12:00:00Z");
    const everything: ListQuery = { board: "all", sort: "top", updates: "all" };
    const now = { current: "Update 2.1" };

    /** Every page of a list, one after the other, until none is left. */
    async function pages(query: ListQuery, more: { author?: string } = {}) {
      const ids: string[][] = [];

      for (let after = query.after, turns = 0; turns < 10; turns += 1) {
        const page = await listStrategies(
          db,
          { ...query, after },
          { ...now, ...more },
        );
        ids.push(page.items.map(({ id }) => id));
        if (!page.next) return ids;

        after = page.next;
      }

      throw new Error("The list never ran out.");
    }

    /**
     * Thirty strategies, ten of which share a score and the moment they were
     * made. By score and by age alike the ten stand where a page ends, so
     * that only their ids say which of them the next page starts with.
     */
    function thirty() {
      const name = (at: number) => `Strategy${String(at).padStart(2, "0")}`;

      return [
        ...Array.from({ length: 18 }, (_, at) => ({
          ...row(name(at), "a", {
            createdAt: new Date(NOON + (18 - at) * HOUR),
          }),
          score: 100 - at,
        })),
        ...Array.from({ length: 10 }, (_, at) => ({
          ...row(name(18 + at), "b", { createdAt: new Date(NOON) }),
          score: 5,
        })),
        {
          ...row(name(28), "a", { createdAt: new Date(NOON - HOUR) }),
          score: 3,
        },
        {
          ...row(name(29), "a", { createdAt: new Date(NOON - 2 * HOUR) }),
          score: 2,
        },
      ];
    }

    it("lists every strategy once and in order, a page at a time", async () => {
      await db.insert(strategies).values(thirty());

      const tied = Array.from({ length: 10 }, (_, at) => `Strategy${27 - at}`);
      const inOrder = [
        ...Array.from(
          { length: 18 },
          (_, at) => `Strategy${String(at).padStart(2, "0")}`,
        ),
        ...tied,
        "Strategy28",
        "Strategy29",
      ];

      for (const sort of ["top", "new"] as const) {
        const read = await pages({ ...everything, sort });

        assert.deepEqual(
          read.map((page) => page.length),
          [PAGE_SIZE, 30 - PAGE_SIZE],
          sort,
        );
        assert.deepEqual(read.flat(), inOrder, sort);
      }
    });

    it("tells apart strategies made in the same thousandth of a second", async () => {
      const count = PAGE_SIZE + 2;
      await db.insert(strategies).values(
        Array.from({ length: count }, (_, at) =>
          row(`Strategy${String(at).padStart(2, "0")}`, "a", {
            createdAt: new Date(NOON),
          }),
        ),
      );
      // Each a millionth of a second after the one before, as the database
      // keeps them: the first is the oldest.
      await db.execute(sql`
        update strategies
        set created_at = created_at
          + substring(id from 9)::int * interval '1 microsecond'
      `);

      const read = await pages({ ...everything, sort: "new" });

      assert.deepEqual(
        read.flat(),
        Array.from(
          { length: count },
          (_, at) => `Strategy${String(count - 1 - at).padStart(2, "0")}`,
        ),
      );
    });

    it("lists the strategies of one board, of one update and of one player", async () => {
      await db.insert(strategies).values([
        { ...row("plain", "a"), score: 4 },
        { ...row("teams", "a"), board: "2v2", score: 3 },
        { ...row("old", "b"), patch: "Update 2.0", score: 2 },
        {
          ...row("oldteams", "b"),
          board: "2v2",
          patch: "Update 2.0",
          score: 1,
        },
      ]);

      const ids = async (query: Partial<ListQuery>, author?: string) =>
        (await pages({ ...everything, ...query }, { author })).flat();

      assert.deepEqual(await ids({}), ["plain", "teams", "old", "oldteams"]);
      assert.deepEqual(await ids({ board: "2v2" }), ["teams", "oldteams"]);
      assert.deepEqual(await ids({ updates: "current" }), ["plain", "teams"]);
      assert.deepEqual(await ids({ board: "2v2", updates: "current" }), [
        "teams",
      ]);
      assert.deepEqual(await ids({ board: "2v2-compact" }), []);
      assert.deepEqual(await ids({}, "bravo"), ["old", "oldteams"]);
      assert.deepEqual(await ids({ updates: "current" }, "bravo"), []);
      assert.deepEqual(await ids({}, "nobody"), []);
    });

    it("never lists a hidden strategy", async () => {
      await db.insert(strategies).values([
        { ...row("shown", "a"), score: 1 },
        { ...row("hidden", "a", { hiddenAt: LONG_AGO }), score: 50 },
      ]);

      for (const sort of ["top", "new"] as const) {
        assert.deepEqual(await pages({ ...everything, sort }), [["shown"]]);
      }
      assert.deepEqual(await pages(everything, { author: "alpha" }), [
        ["shown"],
      ]);
    });

    it("lists a strategy as a row shows it, without its description", async () => {
      await db.insert(strategies).values([
        {
          ...row("s1", "a", {
            createdAt: new Date("2026-12-01T10:00:00.250Z"),
            updatedAt: new Date("2026-12-03T08:30:00Z"),
          }),
          description: "Hold the middle.\n\nThen push.",
          score: 7,
        },
      ]);

      const { items, next } = await listStrategies(db, everything, now);

      assert.equal(next, undefined);
      assert.deepEqual(items[0], {
        id: "s1",
        title: "Strategy s1",
        author: { username: "alpha", displayUsername: "Alpha", verified: true },
        board: "1v1",
        gameUpdate: "Update 2.1",
        score: 7,
        createdAt: "2026-12-01T10:00:00.250Z",
        updatedAt: "2026-12-03T08:30:00.000Z",
        code: "1AACKhUg",
      });
    });

    it("reads a player for their page, whatever capitals the name comes in", async () => {
      await db.insert(strategies).values([
        { ...row("one", "a"), score: 12 },
        { ...row("two", "a"), score: -2 },
        { ...row("hidden", "a", { hiddenAt: LONG_AGO }), score: 40 },
        { ...row("theirs", "b"), score: 5 },
      ]);
      await db
        .update(users)
        .set({ createdAt: new Date("2026-11-30T23:30:00Z") })
        .where(eq(users.id, "a"));

      const alpha = {
        displayUsername: "Alpha",
        verified: true,
        joinedAt: "2026-11-30T23:30:00.000Z",
        count: 2,
        total: 10,
      };
      assert.deepEqual(await getPlayer(db, "alpha"), alpha);
      assert.deepEqual(await getPlayer(db, "ALPHA"), alpha);

      const bravo = await getPlayer(db, "Bravo");
      assert.deepEqual(
        { ...bravo, joinedAt: "" },
        {
          displayUsername: "Bravo",
          verified: false,
          joinedAt: "",
          count: 1,
          total: 5,
        },
      );
    });

    it("has no player for a name nobody has, or for what is no name", async () => {
      await db
        .insert(users)
        .values([{ id: "c", name: "Nameless", email: "c@example.test" }]);

      assert.equal(await getPlayer(db, "charlie"), null);
      assert.equal(await getPlayer(db, ""), null);
      assert.equal(await getPlayer(db, "al"), null);
      assert.equal(await getPlayer(db, "a".repeat(21)), null);
      assert.equal(await getPlayer(db, "alpha'; --"), null);
      assert.equal(await getPlayer(db, "a@example.test"), null);
    });

    it("takes a hidden strategy out of everything, and brings it all back when it is shown", async () => {
      const ID = "Strategy01";
      const COPY = "Strategy02";
      const hide = (hiddenAt: Date | null) =>
        db.update(strategies).set({ hiddenAt }).where(eq(strategies.id, ID));

      await db.insert(users).values(player("c", "Charlie"));
      await db
        .insert(strategies)
        .values([row(ID, "a"), { ...row(COPY, "b"), basedOnId: ID }]);
      await castVote(db, ID, "b", 1);

      /** Everything a page or an action reads about the strategy. */
      const seen = async () => ({
        page: (await getStrategyPage(db, ID))?.score ?? null,
        planner: (await strategyForEditingRow(db, ID))?.title ?? null,
        live: await isLive(db, ID),
        copyNames: (await getStrategyPage(db, COPY))?.basedOn?.id ?? null,
        listed: (await pages(everything)).flat().toSorted(),
        ofAuthor: (await pages(everything, { author: "alpha" })).flat(),
        scores: await scoresOf(db, [ID, COPY]),
        player: await getPlayer(db, "alpha").then((alpha) => [
          alpha?.count,
          alpha?.total,
        ]),
        voter: await votesOf(db, "b", [ID]),
        author: await votesOf(db, "a", [ID]),
      });

      const shown = {
        page: 1,
        planner: `Strategy ${ID}`,
        live: true,
        copyNames: ID,
        listed: [ID, COPY],
        ofAuthor: [ID],
        scores: { [ID]: 1, [COPY]: 0 },
        player: [1, 1],
        voter: { [ID]: 1 },
        author: { [ID]: "own" },
      };
      assert.deepEqual(await seen(), shown);

      await hide(new Date());
      assert.deepEqual(await seen(), {
        page: null,
        planner: null,
        // A copy published now would name nothing, as the one there does.
        live: false,
        copyNames: null,
        listed: [COPY],
        ofAuthor: [],
        scores: { [COPY]: 0 },
        player: [0, 0],
        voter: {},
        author: {},
      });

      // No vote is cast, changed or taken back while it is hidden.
      assert.equal(await castVote(db, ID, "c", 1), null);
      assert.equal(await castVote(db, ID, "b", -1), null);
      assert.equal(await castVote(db, ID, "b", 0), null);
      // Its author changes nothing in it either. It is gone for them too.
      assert.equal(
        await updateTitleAndDescription(db, ID, "a", {
          title: "Other",
          description: "x",
        }),
        false,
      );
      assert.equal(await updateBoard(db, ID, "a", "1AACAKQA", "2v2"), false);

      await hide(null);
      assert.deepEqual(await seen(), shown);
      const back = await stored(ID);
      assert.deepEqual(
        [back.title, back.description, back.code, back.board],
        [`Strategy ${ID}`, null, "1AACKhUg", "1v1"],
      );
    });

    it("lets an author delete a strategy of theirs that is hidden", async () => {
      await db
        .insert(strategies)
        .values([row("hidden", "a", { hiddenAt: LONG_AGO })]);

      assert.equal(await deleteOwnStrategy(db, "hidden", "b"), false);
      assert.equal(await deleteOwnStrategy(db, "hidden", "a"), true);
      assert.deepEqual(await all(), []);
    });
  },
);

describe(
  "the owner's view of strategies",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset } = test!;

    const one = async (id: string) =>
      (await db.select().from(strategies).where(eq(strategies.id, id)))[0];

    beforeEach(async () => {
      await reset();
      await db
        .insert(users)
        .values([
          player("a", "Alpha", { verifiedAt: LONG_AGO }),
          player("b", "Bravo"),
        ]);
      await db.insert(strategies).values([
        { ...row("shown00001", "a"), title: "Fortress wall", score: -4 },
        { ...row("hidden0001", "b", { hiddenAt: LONG_AGO }), score: 7 },
        { ...row("copy000001", "b"), basedOnId: "shown00001" },
      ]);
    });

    it("finds a strategy by its id, hidden or not, with no email", async () => {
      assert.deepEqual(await findStrategy(db, "shown00001"), {
        id: "shown00001",
        title: "Fortress wall",
        author: { username: "alpha", displayUsername: "Alpha", verified: true },
        board: "1v1",
        gameUpdate: "Update 2.1",
        score: -4,
        hidden: false,
      });

      const hidden = await findStrategy(db, "hidden0001");
      assert.deepEqual(
        [hidden?.hidden, hidden?.score, hidden?.author.displayUsername],
        [true, 7, "Bravo"],
      );
      assert.doesNotMatch(JSON.stringify(hidden), /example\.test/);
    });

    it("finds nothing for an id no strategy has", async () => {
      assert.equal(await findStrategy(db, "nothing001"), null);
      assert.equal(await findStrategy(db, "not an id"), null);
    });

    it("hides a strategy and shows it again, and leaves its dates alone", async () => {
      const before = await one("shown00001");

      assert.equal(await hideStrategy(db, "shown00001", true), true);
      assert.equal(await isLive(db, "shown00001"), false);
      const hidden = await one("shown00001");
      assert.ok(hidden.hiddenAt);
      assert.deepEqual(hidden.updatedAt, before.updatedAt);

      assert.equal(await hideStrategy(db, "shown00001", false), true);
      assert.equal(await isLive(db, "shown00001"), true);
      assert.deepEqual((await one("shown00001")).updatedAt, before.updatedAt);
    });

    it("keeps the moment a strategy was hidden when it is hidden again", async () => {
      await hideStrategy(db, "hidden0001", true);

      assert.deepEqual((await one("hidden0001")).hiddenAt, LONG_AGO);
    });

    it("has nothing to hide or delete where there is no strategy", async () => {
      assert.equal(await hideStrategy(db, "nothing001", true), false);
      assert.equal(await deleteStrategyRow(db, "nothing001"), false);
    });

    it("deletes anyone's strategy, and a copy of it stands on its own", async () => {
      assert.equal(await deleteStrategyRow(db, "shown00001"), true);

      assert.equal(await findStrategy(db, "shown00001"), null);
      assert.equal((await one("copy000001")).basedOnId, null);
      assert.equal(await deleteStrategyRow(db, "hidden0001"), true);
    });
  },
);
