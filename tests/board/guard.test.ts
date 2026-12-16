import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  packLayout,
  unpackLayout,
  type CodeTables,
} from "../../lib/board/code.ts";
import { faultIn, KNOWN, outgrown, SEALED } from "../../lib/board/guard.ts";
import { writeLayout } from "../../lib/board/layout-text.ts";

const tables: CodeTables = JSON.parse(
  readFileSync(new URL("../../data/board-codes.json", import.meta.url), "utf8"),
);

const there = (code: string) => unpackLayout(code, tables);

/** Every list of plain names. The boards, which have seats, are checked apart. */
const LISTS = [
  "units",
  "items",
  "techs",
  "upgrades",
  "buildings",
  "specialists",
  "lineups",
] as const;

test("every code written down when the format was made still reads as its layout", () => {
  assert.ok(KNOWN.length >= 3);

  for (const [code, text] of KNOWN) {
    assert.equal(writeLayout(there(code)!), text, code);
  }
});

test("the lists have no fault when they name all the game has", () => {
  assert.equal(faultIn(tables, tables), undefined);
});

test("a name that is in a list twice is a fault", () => {
  for (const list of LISTS) {
    const fault = faultIn(
      { ...tables, [list]: [...tables[list], tables[list][0]] },
      tables,
    );

    assert.match(fault!, /twice/, list);
    assert.ok(fault!.includes(`"${tables[list][0]}"`), list);
    assert.ok(fault!.includes(list), list);
  }
});

test("something new in the game that a list lacks is a fault that says where to add it", () => {
  for (const list of LISTS) {
    const fault = faultIn(tables, {
      ...tables,
      [list]: [...tables[list], "newcomer"],
    });

    assert.ok(fault!.includes(`"newcomer"`), list);
    assert.ok(fault!.includes(list), list);
    assert.match(fault!, /at the end/, list);
  }
});

test("a renamed thing is a fault that names the row to give the new name", () => {
  const renamed = tables.units.map((name) =>
    name === "crawler" ? "creeper" : name,
  );
  const fault = faultIn(tables, { ...tables, units: renamed });

  assert.ok(fault!.includes(`"creeper"`));
  assert.match(fault!, /in its place/);
  assert.ok(fault!.includes(`"crawler"`));
});

test("a board or a seat the lists lack is a fault", () => {
  const [first, ...rest] = tables.boards;

  assert.ok(
    faultIn(tables, {
      ...tables,
      boards: [...tables.boards, { id: "3v3", seats: ["a"] }],
    })!.includes(`"3v3"`),
  );
  assert.ok(
    faultIn(tables, {
      ...tables,
      boards: [{ ...first, seats: [...first.seats, "middle"] }, ...rest],
    })!.includes(`"middle"`),
  );
});

test("a list with more names than a code has room for is a fault", () => {
  const crowded = {
    ...tables,
    units: [
      ...tables.units,
      ...Array.from({ length: 40 }, (_, at) => `unit-${at}`),
    ],
  };

  assert.match(faultIn(crowded, crowded)!, /room for 64/);
});

test("a known code that reads as another layout is a fault", () => {
  const [code] = KNOWN[0];
  const fault = faultIn(tables, tables, [[code, "1v1/solo/fang.10.32"]]);

  assert.match(fault!, /no longer/);
  assert.ok(fault!.includes(code));
  assert.ok(fault!.includes("1v1/solo/fang.10.32"));
  assert.ok(fault!.includes(KNOWN[0][1]));
});

test("every known code is the one its layout packs to today", () => {
  for (const [code] of KNOWN) {
    assert.equal(packLayout(there(code)!, tables), code);
  }
});

test("a name moved, removed or put in the middle of a list is a fault, wherever it is", () => {
  for (const list of LISTS) {
    const names = tables[list];
    const last = names.length - 1;
    const moved = names.map((name, at) =>
      at === last ? names[last - 1] : at === last - 1 ? names[last] : name,
    );
    const inserted = [...names.slice(0, last), "newcomer", names[last]];
    const removed = names.filter((_, at) => at !== last - 1);

    for (const changed of [moved, inserted, removed]) {
      const lists = { ...tables, [list]: changed };

      assert.match(faultIn(lists, lists)!, /made with/, list);
    }
  }
});

test("a seat moved in a board's list is a fault", () => {
  const boards = tables.boards.map(({ id, seats }) => ({
    id,
    seats: [...seats].reverse(),
  }));
  const lists = { ...tables, boards };

  assert.match(faultIn(lists, lists)!, /made with/);
});

test("names added at the end of a list have to be sealed, and the fault says how", () => {
  const more = {
    ...tables,
    units: [...tables.units, "newcomer-a", "newcomer-b"],
  };
  const fault = faultIn(more, more);

  assert.match(fault!, /units/);
  assert.match(fault!, /SEALED/);

  // The count and mark it gives are the ones that seal the longer list.
  const [, count, mark] = /\[(\d+), "([a-z0-9]+)"\]/.exec(fault!)!;
  const sealed = {
    ...SEALED,
    units: [Number(count), mark] as [number, string],
  };

  assert.equal(Number(count), more.units.length);
  assert.equal(faultIn(more, more, KNOWN, sealed), undefined);
});

test("once sealed, an added name cannot change places either", () => {
  const more = {
    ...tables,
    units: [...tables.units, "newcomer-a", "newcomer-b"],
  };
  const [, count, mark] = /\[(\d+), "([a-z0-9]+)"\]/.exec(
    faultIn(more, more)!,
  )!;
  const sealed = {
    ...SEALED,
    units: [Number(count), mark] as [number, string],
  };
  const swapped = {
    ...tables,
    units: [...tables.units, "newcomer-b", "newcomer-a"],
  };
  const dropped = { ...tables, units: [...tables.units, "newcomer-b"] };

  assert.match(faultIn(swapped, swapped, KNOWN, sealed)!, /made with/);
  assert.match(faultIn(dropped, dropped, KNOWN, sealed)!, /made with/);
});

test("a new board or seat at the end has to be sealed too", () => {
  const more = {
    ...tables,
    boards: [...tables.boards, { id: "3v3", seats: ["a", "b"] }],
  };

  assert.match(faultIn(more, more)!, /SEALED/);
});

test("every name in the lists is sealed today", () => {
  const sealed: Record<string, unknown[]> = tables;

  for (const [list, [count]] of Object.entries(SEALED)) {
    assert.equal(sealed[list].length, count, list);
  }
});

// What the game has most of today, with room to spare in a code.
const TODAY = {
  level: 9,
  squares: 72,
  techs: 10,
  reinforcements: 6,
  times: 5,
  units: 30,
  purchases: 14,
  specialists: 16,
  lineups: 29,
  planned: 3,
  listed: 29,
};

test("the game as it is today fits in a code", () => {
  assert.equal(outgrown(TODAY), undefined);
});

test("the most a code has room for still fits", () => {
  assert.equal(
    outgrown({
      level: 15,
      squares: 128,
      techs: 15,
      reinforcements: 15,
      times: 16,
      units: 63,
      purchases: 63,
      specialists: 32,
      lineups: 64,
      planned: 3,
      listed: 63,
    }),
    undefined,
  );
});

test("the build stops when the game outgrows a part of a code", () => {
  assert.match(outgrown({ ...TODAY, level: 16 })!, /level 16.*15/);
  assert.match(outgrown({ ...TODAY, squares: 129 })!, /129 squares.*128/);
  assert.match(outgrown({ ...TODAY, techs: 16 })!, /16 techs.*15/);
  assert.match(
    outgrown({ ...TODAY, reinforcements: 16 })!,
    /16 reinforcements.*15/,
  );
  assert.match(outgrown({ ...TODAY, times: 17 })!, /17 times.*16/);
  // A side's kits and its purchases are each counted in a code, up to 63.
  assert.match(outgrown({ ...TODAY, units: 64 })!, /64 units.*63/);
  assert.match(outgrown({ ...TODAY, purchases: 64 })!, /64 purchases.*63/);
  // Your Plan names a specialist and a lineup by its place in a list.
  assert.match(outgrown({ ...TODAY, specialists: 33 })!, /33 specialists.*32/);
  assert.match(outgrown({ ...TODAY, lineups: 65 })!, /65 starting lineups.*64/);
  // It also says how many it names of each.
  assert.match(outgrown({ ...TODAY, planned: 4 })!, /4 specialists.*3/);
  assert.match(outgrown({ ...TODAY, listed: 64 })!, /64 lineups or.*63/);
});

test("what to do about it is in the message", () => {
  assert.match(outgrown({ ...TODAY, techs: 16 })!, /new format/);
});
