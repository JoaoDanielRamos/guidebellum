import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  boardAddress,
  codeIn,
  MAX_CODE,
  packLayout,
  unpackLayout,
  type CodeTables,
} from "../../lib/board/code.ts";
import { KNOWN } from "../../lib/board/guard.ts";
import { writeLayout } from "../../lib/board/layout-text.ts";
import {
  NO_ARMIES,
  EMPTY_YOUR_PLAN,
  STARTING,
  type Army,
  type Layout,
  type Squad,
} from "../../lib/board/layout.ts";

const tables: CodeTables = JSON.parse(
  readFileSync(new URL("../../data/board-codes.json", import.meta.url), "utf8"),
);

/** A layout as its keys and values alone, so one with `level: undefined` equals one with no level. */
const plain = (layout: Layout | undefined) =>
  JSON.parse(JSON.stringify(layout ?? null));

const there = (code: string) => unpackLayout(code, tables);
const back = (layout: Layout) => there(packLayout(layout, tables));

/** Squads from the text a layout is written as: `unit.column.row[t][.level][.item]`. */
function squadsOf(text: string): Squad[] {
  return text.split("_").map((part) => {
    const [unit, column, row, ...rest] = part.split(".");
    const level = rest.map(Number).find((extra) => extra > 1);
    const item = rest.find((extra) => Number.isNaN(Number(extra)));

    return {
      unit,
      column: Number(column),
      row: parseInt(row, 10),
      turned: row.endsWith("t"),
      ...(level ? { level } : {}),
      ...(item ? { item } : {}),
    };
  });
}

const everything: Layout = {
  board: "2v2",
  seat: "right",
  squads: [
    { unit: "crawler", column: 12, row: 40, turned: false },
    { unit: "marksman", column: 20, row: 44, turned: true, level: 2 },
    { unit: "mountain", column: 0, row: 0, turned: false, level: 9 },
    {
      unit: "sledgehammer",
      column: 71,
      row: 61,
      turned: true,
      level: 3,
      item: tables.items[tables.items.length - 1],
    },
    { unit: "fang", column: 30, row: 32, turned: false, item: tables.items[0] },
  ],
  armies: {
    yours: {
      purchases: { [tables.upgrades[0]]: 9, [tables.upgrades[136]]: 1 },
      kits: {
        marksman: {
          techs: [tables.techs[119], tables.techs[0], tables.techs[57]],
          reinforcements: [tables.upgrades[40]],
        },
        crawler: {
          techs: [],
          reinforcements: [tables.upgrades[41], tables.upgrades[42]],
        },
      },
    },
    enemy: {
      purchases: { [tables.upgrades[77]]: 2 },
      kits: { fang: { techs: [tables.techs[5]], reinforcements: [] } },
    },
  },
  built: {
    yours: { ids: [], reversed: false },
    enemy: { ids: ["defensive-wall", "anti-armor-cannon"], reversed: true },
  },
  yourPlan: EMPTY_YOUR_PLAN,
};

test("a layout comes back from its code as it went in", () => {
  assert.deepEqual(plain(back(everything)), plain(everything));
});

/** The same numbers every run. */
function dice(seed: number) {
  let state = seed;
  return (below: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * below);
  };
}

function some<T>(
  roll: (below: number) => number,
  from: T[],
  most: number,
): T[] {
  const picked: T[] = [];
  for (let count = roll(most + 1); count > 0; count--) {
    const one = from[roll(from.length)];
    if (!picked.includes(one)) picked.push(one);
  }
  return picked;
}

function anyLayout(seed: number): Layout {
  const roll = dice(seed);
  const board = tables.boards[roll(tables.boards.length)];
  const army = (): Army => ({
    purchases: Object.fromEntries(
      some(roll, tables.upgrades, 3).map((id) => [id, 1 + roll(9)]),
    ),
    kits: Object.fromEntries(
      some(roll, tables.units, 4).map((unit) => [
        unit,
        {
          techs: [
            tables.techs[roll(tables.techs.length)],
            ...some(roll, tables.techs, 5),
          ].filter((id, index, all) => all.indexOf(id) === index),
          reinforcements: some(roll, tables.upgrades, 2),
        },
      ]),
    ),
  });
  const built = () => ({
    ids: tables.buildings.filter(() => roll(2) === 1),
    reversed: roll(2) === 1,
  });

  return {
    board: board.id,
    seat: board.seats[roll(board.seats.length)],
    squads: Array.from({ length: roll(61) }, () => ({
      unit: tables.units[roll(tables.units.length)],
      column: roll(72),
      row: roll(62),
      turned: roll(2) === 1,
      ...(roll(3) === 0 ? { level: 2 + roll(8) } : {}),
      ...(roll(4) === 0
        ? { item: tables.items[roll(tables.items.length)] }
        : {}),
    })),
    armies: { yours: army(), enemy: army() },
    built: { yours: built(), enemy: built() },
    yourPlan: EMPTY_YOUR_PLAN,
  };
}

test("three hundred made-up layouts come back as they went in", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const layout = anyLayout(seed);
    const returned = back(layout);

    assert.deepEqual(plain(returned), plain(layout), `seed ${seed}`);
    assert.equal(writeLayout(returned!), writeLayout(layout), `seed ${seed}`);
  }
});

test("the same layout always gives the same code", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const layout = anyLayout(seed);
    const code = packLayout(layout, tables);

    assert.equal(packLayout(anyLayout(seed), tables), code);
    assert.equal(packLayout(there(code)!, tables), code);
  }
});

test("a code is the version and then letters, digits, - and _ only", () => {
  for (let seed = 1; seed <= 50; seed++) {
    assert.match(packLayout(anyLayout(seed), tables), /^1[A-Za-z0-9_-]+$/);
  }
});

test("what the layout's text leaves out, the code leaves out", () => {
  const layout: Layout = {
    board: "1v1",
    seat: "solo",
    squads: [{ unit: "crawler", column: 10, row: 32, turned: false }],
    armies: {
      yours: {
        purchases: { [tables.upgrades[0]]: 0 },
        kits: { crawler: { techs: [], reinforcements: [] } },
      },
      enemy: NO_ARMIES.enemy,
    },
    built: {
      yours: { ids: STARTING, reversed: false },
      enemy: { ids: STARTING, reversed: false },
    },
    yourPlan: EMPTY_YOUR_PLAN,
  };

  assert.deepEqual(back(layout)?.armies, NO_ARMIES);
  assert.equal(writeLayout(back(layout)!), writeLayout(layout));
});

const YOURS =
  "crawler.10.32_crawler.16.32_fang.23.32_fang.29.32_crawler.41.32_crawler.47.32_fang.53.32_mustang.59.32_sledgehammer.14.36_sledgehammer.34.36_steel-ball.26.39_arclight.18.37_marksman.33.41.3_marksman.40.40_rhino.44.39_vulcan.30.45.2_fortress.38.46_stormcaller.12.50_stormcaller.52.50_melting-point.24.52_overlord.42.54_farseer.56.44_wasp.0.12_hound.60.40t";
const ENEMY =
  "crawler.12.28_crawler.20.28_fang.28.28_fang.36.28_crawler.44.28_hound.54.28_mustang.14.24_mustang.34.24_sabertooth.26.22_tarantula.40.21_phoenix.30.17_phoenix.44.17_raiden.34.8_scorpion.18.8_war-factory.52.4_hacker.67.40";

test("a board of forty squads is a code of under 220 characters", () => {
  const layout: Layout = {
    board: "1v1",
    seat: "solo",
    squads: squadsOf(`${YOURS}_${ENEMY}`),
    armies: {
      yours: {
        purchases: { [tables.upgrades[3]]: 2, [tables.upgrades[9]]: 1 },
        kits: {
          marksman: {
            techs: tables.techs.slice(0, 4),
            reinforcements: [tables.upgrades[50]],
          },
          crawler: { techs: tables.techs.slice(10, 13), reinforcements: [] },
        },
      },
      enemy: {
        purchases: {},
        kits: {
          fang: { techs: tables.techs.slice(20, 22), reinforcements: [] },
        },
      },
    },
    built: {
      yours: { ids: STARTING, reversed: false },
      enemy: { ids: STARTING, reversed: false },
    },
    yourPlan: EMPTY_YOUR_PLAN,
  };
  const code = packLayout(layout, tables);

  assert.equal(layout.squads.length, 40);
  assert.ok(code.length < 220, `${code.length} characters`);
  assert.ok(
    code.length * 4 < writeLayout(layout).length,
    "a quarter of the text",
  );
});

test("one squad on the first board is a code of under 16 characters", () => {
  const code = packLayout(
    {
      board: "1v1",
      seat: "solo",
      squads: [{ unit: "crawler", column: 10, row: 32, turned: false }],
      armies: NO_ARMIES,
      built: {
        yours: { ids: STARTING, reversed: false },
        enemy: { ids: STARTING, reversed: false },
      },
      yourPlan: EMPTY_YOUR_PLAN,
    },
    tables,
  );

  assert.ok(code.length < 16, `${code.length} characters`);
});

test("what is not a code reads as nothing", () => {
  const code = packLayout(everything, tables);

  for (const broken of [
    "",
    "1",
    `2${code.slice(1)}`,
    "1!!!",
    `1${code.slice(1, 4)}/${code.slice(5)}`,
    code.slice(0, code.length / 2),
    `1${"A".repeat(MAX_CODE)}`,
  ]) {
    assert.equal(there(broken), undefined, JSON.stringify(broken.slice(0, 24)));
  }
});

test("a code names no board the tables lack", () => {
  const more = {
    ...tables,
    boards: [...tables.boards, { id: "new", seats: ["a"] }],
  };
  const code = packLayout({ ...everything, board: "new", seat: "a" }, more);

  assert.equal(there(code), undefined);
});

test("a layout on a board the tables lack has no code", () => {
  assert.equal(packLayout({ ...everything, board: "new" }, tables), "");
  assert.equal(packLayout({ ...everything, seat: "middle" }, tables), "");
});

test("a squad of a unit the tables lack is left out and the rest kept", () => {
  const more = { ...tables, units: [...tables.units, "newcomer"] };
  const code = packLayout(
    {
      ...everything,
      squads: [
        { unit: "newcomer", column: 5, row: 5, turned: false, level: 4 },
        ...everything.squads,
      ],
    },
    more,
  );

  assert.deepEqual(plain(there(code)), plain(everything));
});

/** A board with squads, an army and kits. */
const base = there(KNOWN[1][0])!;

test("a board with nothing in Your Plan keeps its format-1 code", () => {
  for (const [code] of KNOWN.filter(([known]) => known.startsWith("1"))) {
    assert.equal(packLayout(there(code)!, tables), code);
  }
});

test("a board with Your Plan is format 2 and comes back whole", () => {
  const withYourPlan = {
    ...there("1AACAKQA")!,
    yourPlan: {
      specialists: ["fortified-specialist", "training-specialist"],
      lineups: ["marksman-sledgehammer"],
      reinforcements: ["shield-airdrop", "supply-enhancement"],
    },
  };
  const code = packLayout(withYourPlan, tables);

  assert.equal(code[0], "2");
  assert.deepEqual(unpackLayout(code, tables), withYourPlan);
});

test("Your Plan put together in any order, with a name twice, has one code", () => {
  const yourPlan = {
    specialists: ["fortified-specialist", "training-specialist"],
    lineups: ["marksman-sledgehammer", "crawler-mustang"],
    reinforcements: ["shield-airdrop", "supply-enhancement"],
  };
  const jumbled = {
    specialists: [
      "training-specialist",
      "fortified-specialist",
      "training-specialist",
    ],
    lineups: ["crawler-mustang", "marksman-sledgehammer"],
    reinforcements: [
      "supply-enhancement",
      "shield-airdrop",
      "supply-enhancement",
    ],
  };

  assert.equal(
    packLayout({ ...base, yourPlan: jumbled }, tables),
    packLayout({ ...base, yourPlan }, tables),
  );
  assert.deepEqual(back({ ...base, yourPlan: jumbled })?.yourPlan, yourPlan);
});

test("Your Plan of names the tables lack is empty, and the code stays format 1", () => {
  const yourPlan = {
    specialists: ["future-specialist"],
    lineups: [],
    reinforcements: [],
  };

  assert.equal(packLayout({ ...base, yourPlan }, tables), KNOWN[1][0]);
});

test("a specialist the tables do not have yet is left out, the rest kept", () => {
  const newer = {
    ...tables,
    specialists: [...tables.specialists, "future-specialist"],
  };
  const code = packLayout(
    {
      ...base,
      yourPlan: {
        specialists: ["future-specialist", "giant-specialist"],
        lineups: [],
        reinforcements: [],
      },
    },
    newer,
  );
  const read = unpackLayout(code, tables)!;

  assert.deepEqual(read.yourPlan.specialists, ["giant-specialist"]);
  assert.deepEqual(read.squads, base.squads);
});

test("a format-2 code cut inside Your Plan reads as nothing", () => {
  const code = packLayout(
    {
      ...base,
      yourPlan: {
        specialists: [],
        lineups: tables.lineups.slice(0, 10),
        reinforcements: [],
      },
    },
    tables,
  );

  assert.equal(unpackLayout(code.slice(0, -3), tables), undefined);
});

test("a board's address is /board with its code, or /board alone", () => {
  assert.equal(boardAddress(""), "/board");
  assert.equal(boardAddress("1abc"), "/board/1abc");
});

test("the code is read back out of an address", () => {
  assert.equal(codeIn("/board/1abc"), "1abc");
  assert.equal(codeIn("/board/1a-_c/"), "1a-_c");
  assert.equal(codeIn("/board"), undefined);
  assert.equal(codeIn("/board/"), undefined);
  assert.equal(codeIn("/units/crawler"), undefined);
  assert.equal(codeIn("/boards/1abc"), undefined);
});
