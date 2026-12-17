import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import type { Board, BoardUnit, Seat } from "@/lib/board/types";
import {
  NO_ARMIES,
  EMPTY_YOUR_PLAN,
  STARTING,
  withoutGone,
  type Layout,
  type Squad,
} from "../../lib/board/layout.ts";
import { supplyOf } from "../../lib/board/supply.ts";
import { isEnemyUntouched } from "../../lib/board/untouched.ts";
import {
  missingParts,
  partsOf,
  type PartsData,
  rowPartsOf,
} from "../../lib/strategies/parts.ts";

// A real seat, for its grounds. Everything set down on it here is made up.
const boards: Board[] = JSON.parse(
  readFileSync(new URL("../../data/boards.json", import.meta.url), "utf8"),
).boards;
const board = boards[0];
const seat = board.seats[0];

const unit = (slug: string, cost: number) =>
  [slug, { slug, stats: { cost } } as BoardUnit] as const;

const data: PartsData = {
  units: new Map([
    unit("crawler", 100),
    unit("marksman", 100),
    unit("fortress", 400),
    unit("vulcan", 400),
  ]),
  towerUpgrades: [
    { id: "field-recovery", center: "research" },
    { id: "elite-recruitment", center: "command" },
  ],
  categories: new Map([
    ["missile-strike", "power"],
    ["shield-generator", "support"],
  ]),
};

/** A squad on the player's own field, so many squares along its first row. */
const mine = (
  slug: string,
  along: number,
  more: Partial<Squad> = {},
): Squad => ({
  unit: slug,
  column: seat.field.column + along,
  row: seat.field.row,
  turned: false,
  ...more,
});

/** The same on the enemy's field. */
const theirs = (
  slug: string,
  along: number,
  more: Partial<Squad> = {},
): Squad => ({
  unit: slug,
  column: seat.enemy.column + along,
  row: seat.enemy.row,
  turned: false,
  ...more,
});

const START = { ids: STARTING, reversed: false };

const layout = (change: Partial<Layout> = {}): Layout & { at: Seat } => ({
  board: board.id,
  seat: seat.id,
  squads: [],
  armies: NO_ARMIES,
  built: { yours: START, enemy: START },
  yourPlan: EMPTY_YOUR_PLAN,
  ...change,
  at: seat,
});

/** One of everything a strategy shows, on both sides. */
const FULL = layout({
  squads: [
    mine("fortress", 0, { level: 3, item: "armor-plating" }),
    mine("marksman", 6),
    theirs("vulcan", 0, { item: "absorption-module" }),
  ],
  armies: {
    yours: {
      purchases: { "improved-armor": 2, "field-recovery": 1 },
      kits: {
        fortress: { techs: ["barrier"], reinforcements: ["extended-range"] },
      },
    },
    enemy: {
      purchases: { "improved-armor": 1 },
      kits: {
        vulcan: {
          techs: ["scorching-fire"],
          reinforcements: ["mass-produced"],
        },
      },
    },
  },
  built: {
    yours: START,
    enemy: { ids: ["defensive-wall", "anti-armor-cannon"], reversed: false },
  },
  yourPlan: {
    specialists: ["fortified-specialist"],
    lineups: ["hounds-and-mustangs"],
    reinforcements: ["missile-strike", "shield-generator"],
  },
});

test("squads cost what their units cost, added up", () => {
  const squads = [mine("fortress", 0), mine("marksman", 6), mine("unknown", 9)];
  assert.equal(supplyOf(squads, data.units), 500);
  assert.equal(supplyOf([], data.units), 0);
});

test("a unit's line has its squads counted, their levels and its tech", () => {
  const parts = partsOf(
    layout({
      squads: [
        mine("fortress", 0, { level: 2 }),
        mine("fortress", 6, { level: 3 }),
        mine("fortress", 12),
      ],
      armies: {
        ...NO_ARMIES,
        yours: {
          purchases: {},
          kits: { fortress: { techs: ["barrier"], reinforcements: [] } },
        },
      },
    }),
    data,
  );

  assert.equal(parts.board, board.id);
  assert.deepEqual(parts.yours.units, [
    {
      unit: "fortress",
      count: 3,
      levels: [3, 2, 1],
      supply: 1200,
      techs: ["barrier"],
    },
  ]);
  assert.deepEqual(parts.yours.built, START);
});

test("units come in the order of what was spent, then of how many squads", () => {
  const parts = partsOf(
    layout({
      squads: [
        mine("marksman", 0),
        mine("fortress", 2),
        mine("crawler", 8),
        mine("crawler", 10),
        mine("crawler", 12),
        mine("crawler", 14),
      ],
    }),
    data,
  );

  assert.deepEqual(
    parts.yours.units.map(({ unit: slug, supply, count }) => [
      slug,
      supply,
      count,
    ]),
    [
      ["crawler", 400, 4],
      ["fortress", 400, 1],
      ["marksman", 100, 1],
    ],
  );
});

test("an item on two squads of one unit shows once", () => {
  const parts = partsOf(
    layout({
      squads: [
        mine("marksman", 0, { item: "laser-sights" }),
        mine("marksman", 2, { item: "laser-sights" }),
        mine("fortress", 6),
      ],
    }),
    data,
  );

  // A unit that gets nothing has no row.
  assert.deepEqual(parts.recommended.units, [
    { unit: "marksman", reinforcements: [], items: ["laser-sights"] },
  ]);
});

test("a unit's reinforcements and items share its row", () => {
  const { recommended } = partsOf(FULL, data);

  assert.deepEqual(recommended.units, [
    {
      unit: "fortress",
      reinforcements: ["extended-range"],
      items: ["armor-plating"],
    },
  ]);
});

test("what the army bought is split into its reinforcements and its tower upgrades", () => {
  const { recommended } = partsOf(
    layout({
      squads: [mine("marksman", 0)],
      armies: {
        ...NO_ARMIES,
        yours: {
          purchases: {
            "improved-armor": 2,
            "elite-recruitment": 1,
            "field-recovery": 1,
            "mass-recruitment": 0,
          },
          kits: {},
        },
      },
    }),
    data,
  );

  assert.deepEqual(recommended.army, { "improved-armor": 2 });
  assert.deepEqual(recommended.research, ["field-recovery"]);
  assert.deepEqual(recommended.command, ["elite-recruitment"]);
});

test("the reinforcements of Your Plan are split into powers and support", () => {
  const parts = partsOf(FULL, data);

  assert.deepEqual(parts.recommended.powers, ["missile-strike"]);
  assert.deepEqual(parts.recommended.support, ["shield-generator"]);
  assert.deepEqual(parts.specialists, ["fortified-specialist"]);
  assert.deepEqual(parts.lineups, ["hounds-and-mustangs"]);
});

test("an enemy side left as the board starts it shows nothing", () => {
  const before = layout({ squads: [mine("marksman", 0)] });

  // With the wall and the cannon of before Update 2.2, and with the wall alone.
  for (const untouched of [before, withoutGone(before)]) {
    assert.equal(isEnemyUntouched(untouched), true);
    assert.equal(partsOf(untouched, data).enemy, null);
  }
});

test("an enemy squad, upgrade or changed building is an enemy side", () => {
  const touched = [
    layout({ squads: [theirs("vulcan", 0)] }),
    layout({
      armies: {
        ...NO_ARMIES,
        enemy: { purchases: { "improved-armor": 1 }, kits: {} },
      },
    }),
    layout({
      built: {
        yours: START,
        enemy: { ids: [], reversed: false },
      },
    }),
    layout({
      built: { yours: START, enemy: { ids: STARTING, reversed: true } },
    }),
    layout({
      built: {
        yours: START,
        enemy: { ids: ["defensive-wall"], reversed: true },
      },
    }),
  ];

  for (const one of touched) {
    assert.equal(isEnemyUntouched(one), false);
    assert.notEqual(partsOf(one, data).enemy, null);
  }

  // An upgrade taken no times is not one.
  assert.equal(
    isEnemyUntouched(
      layout({
        armies: {
          ...NO_ARMIES,
          enemy: { purchases: { "improved-armor": 0 }, kits: {} },
        },
      }),
    ),
    true,
  );
});

test("the enemy's side lists its units, tech, reinforcements, items and purchases", () => {
  const { enemy } = partsOf(FULL, data);

  assert.deepEqual(enemy, {
    units: [
      {
        unit: "vulcan",
        count: 1,
        levels: [1],
        supply: 400,
        techs: ["scorching-fire"],
      },
    ],
    built: { ids: ["defensive-wall", "anti-armor-cannon"], reversed: false },
    reinforcements: ["mass-produced"],
    items: ["absorption-module"],
    army: { "improved-armor": 1 },
  });
});

test("tech and reinforcements of a unit with no squad on the board are not shown", () => {
  const leftover = layout({
    squads: [mine("marksman", 0)],
    armies: {
      yours: {
        purchases: {},
        kits: {
          fortress: { techs: ["barrier"], reinforcements: ["extended-range"] },
        },
      },
      enemy: {
        purchases: {},
        kits: { vulcan: { techs: ["scorching-fire"], reinforcements: [] } },
      },
    },
  });
  const parts = partsOf(leftover, data);

  assert.deepEqual(
    parts.yours.units.map(({ unit: slug }) => slug),
    ["marksman"],
  );
  assert.deepEqual(parts.recommended.units, []);
  // Nor does what is left of an enemy that was taken off make an enemy side.
  assert.equal(isEnemyUntouched(leftover), true);
  assert.equal(parts.enemy, null);
});

test("a squad counts for the side whose ground it stands on", () => {
  const parts = partsOf(
    layout({
      squads: [mine("marksman", 0), theirs("marksman", 0)],
      armies: {
        yours: {
          purchases: {},
          kits: { marksman: { techs: ["range"], reinforcements: [] } },
        },
        enemy: {
          purchases: {},
          kits: { marksman: { techs: ["shooting-squad"], reinforcements: [] } },
        },
      },
    }),
    data,
  );

  assert.deepEqual(parts.yours.units[0].techs, ["range"]);
  assert.deepEqual(parts.enemy?.units[0].techs, ["shooting-squad"]);
  assert.equal(parts.yours.units[0].count, 1);
});

test("a strategy with one of everything lacks no part", () => {
  assert.deepEqual(missingParts(partsOf(FULL, data)), []);
});

test("each part that is empty is named", () => {
  const without = (change: Partial<Layout>) =>
    missingParts(partsOf({ ...FULL, ...change }, data));

  assert.deepEqual(without({ yourPlan: { ...FULL.yourPlan, lineups: [] } }), [
    "yourPlan.lineups",
  ]);
  assert.deepEqual(
    without({ yourPlan: { ...FULL.yourPlan, reinforcements: [] } }),
    ["yourPlan.reinforcements"],
  );
  assert.deepEqual(without({ built: { yours: START, enemy: START } }), [
    "built",
  ]);
  assert.deepEqual(
    without({ armies: { ...FULL.armies, enemy: NO_ARMIES.enemy } }),
    ["enemy.techs", "enemy.reinforcements", "enemy.purchases"],
  );
  assert.deepEqual(
    without({
      squads: [
        mine("fortress", 0, { item: "armor-plating" }),
        theirs("vulcan", 0, { item: "absorption-module" }),
      ],
    }),
    ["levels"],
  );
  assert.deepEqual(missingParts(partsOf(layout(), data)), [
    "squads",
    "levels",
    "items",
    "yours.techs",
    "yours.reinforcements",
    "yours.purchases",
    "enemy.techs",
    "enemy.reinforcements",
    "enemy.items",
    "enemy.purchases",
    "built",
    "yourPlan.specialists",
    "yourPlan.lineups",
    "yourPlan.reinforcements",
  ]);
});

test("a row shows the units most was spent on, and the specialists", () => {
  const parts = partsOf(
    layout({
      squads: [
        mine("crawler", 0),
        mine("marksman", 6, { level: 2 }),
        mine("marksman", 12, { level: 3 }),
        mine("fortress", 18),
        mine("vulcan", 24),
        mine("vulcan", 30),
        mine("sabertooth", 36),
        theirs("vulcan", 0),
      ],
      yourPlan: { ...EMPTY_YOUR_PLAN, specialists: ["giant-specialist"] },
    }),
    {
      ...data,
      units: new Map([...data.units, unit("sabertooth", 200)]),
    },
  );

  assert.deepEqual(rowPartsOf(parts), {
    units: [
      { unit: "vulcan", count: 2, level: 1 },
      { unit: "fortress", count: 1, level: 1 },
      { unit: "marksman", count: 2, level: 3 },
      { unit: "sabertooth", count: 1, level: 1 },
    ],
    specialists: ["giant-specialist"],
  });
  assert.deepEqual(rowPartsOf(partsOf(layout(), data)), {
    units: [],
    specialists: [],
  });
});
