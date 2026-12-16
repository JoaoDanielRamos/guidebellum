import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  packLayout,
  unpackLayout,
  type CodeTables,
} from "../../lib/board/code.ts";
import {
  EVERY_PART,
  lostParts,
  PARTS,
  partsIn,
  type LayoutPart,
} from "../../lib/board/every-part.ts";
import type { Layout } from "../../lib/board/layout.ts";

const tables: CodeTables = JSON.parse(
  readFileSync(new URL("../../data/board-codes.json", import.meta.url), "utf8"),
);

test("the every-part board reads back to its own code", () => {
  const layout = unpackLayout(EVERY_PART, tables);

  assert.ok(layout);
  assert.equal(packLayout(layout, tables), EVERY_PART);
});

test("the every-part board has something in every part", () => {
  const parts = partsIn(unpackLayout(EVERY_PART, tables)!);

  for (const name of PARTS) {
    assert.ok(parts[name].length > 0, `nothing in ${name}`);
  }
});

/** A board with one of every part, made by hand on the 1v1 board. */
const full: Layout = {
  board: "1v1",
  seat: "solo",
  squads: [
    // Two of the player's own, on the lower half, and one of the enemy's.
    {
      unit: "marksman",
      column: 33,
      row: 41,
      turned: false,
      level: 3,
      item: "laser-sights",
    },
    { unit: "fang", column: 23, row: 45, turned: false },
    { unit: "rhino", column: 20, row: 10, turned: false, item: "heavy-armor" },
  ],
  armies: {
    yours: {
      purchases: { "advanced-targeting-system": 2, "attack-enhancement": 1 },
      kits: {
        marksman: {
          techs: ["range-enhancement", "elite-marksman"],
          reinforcements: ["extended-range-marksman"],
        },
      },
    },
    enemy: {
      purchases: { "advanced-offensive-tactics": 1 },
      kits: {
        rhino: { techs: ["whirlwind"], reinforcements: ["berserk-rhino"] },
      },
    },
  },
  built: {
    yours: { ids: ["defensive-wall", "anti-armor-cannon"], reversed: false },
    enemy: { ids: ["defensive-wall", "rapid-fire-cannon"], reversed: false },
  },
  yourPlan: {
    specialists: ["fortified-specialist", "training-specialist"],
    lineups: ["fang-steel-ball", "hound-mustang"],
    reinforcements: ["missile-strike", "supply-enhancement"],
  },
};

/** A copy to change, so that no test changes the board for the next. */
const copy = (): Layout => structuredClone(full);

test("the board made by hand has something in every part", () => {
  const parts = partsIn(full);

  for (const name of PARTS) {
    assert.ok(parts[name].length > 0, `nothing in ${name}`);
  }
});

test("a layout loses nothing against itself", () => {
  assert.deepEqual(lostParts(full, copy()), []);
});

test("what a layout has gained is not a loss", () => {
  const more = copy();
  more.squads.push({ unit: "crawler", column: 40, row: 50, turned: false });
  more.armies.enemy.purchases["enhanced-range"] = 1;
  more.yourPlan.reinforcements.push("smoke-bomb");

  assert.deepEqual(lostParts(full, more), []);
});

/** For each part, the change that takes that part away and no other. */
const WITHOUT: Record<LayoutPart, (layout: Layout) => void> = {
  squads: ({ squads }) => squads.splice(1, 1),
  levels: ({ squads }) => delete squads[0].level,
  items: ({ squads }) => delete squads[0].item,
  "yours.techs": ({ armies }) => armies.yours.kits.marksman.techs.pop(),
  "yours.reinforcements": ({ armies }) =>
    armies.yours.kits.marksman.reinforcements.pop(),
  // One taken twice is not the same one taken once.
  "yours.purchases": ({ armies }) =>
    (armies.yours.purchases["advanced-targeting-system"] = 1),
  "enemy.techs": ({ armies }) => armies.enemy.kits.rhino.techs.pop(),
  "enemy.reinforcements": ({ armies }) =>
    armies.enemy.kits.rhino.reinforcements.pop(),
  "enemy.items": ({ squads }) => delete squads[2].item,
  "enemy.purchases": ({ armies }) =>
    delete armies.enemy.purchases["advanced-offensive-tactics"],
  built: ({ built }) =>
    (built.yours.ids = ["defensive-wall", "rapid-fire-cannon"]),
  "yourPlan.specialists": ({ yourPlan }) => yourPlan.specialists.pop(),
  "yourPlan.lineups": ({ yourPlan }) => yourPlan.lineups.pop(),
  "yourPlan.reinforcements": ({ yourPlan }) => yourPlan.reinforcements.shift(),
};

for (const name of PARTS) {
  test(`a layout that lost its ${name} is told so`, () => {
    const less = copy();
    WITHOUT[name](less);

    assert.deepEqual(lostParts(full, less), [name]);
  });
}

test("every loss is named, in the order of the parts", () => {
  const less = copy();
  WITHOUT["yourPlan.reinforcements"](less);
  WITHOUT["enemy.items"](less);
  WITHOUT.levels(less);

  assert.deepEqual(lostParts(full, less), [
    "levels",
    "enemy.items",
    "yourPlan.reinforcements",
  ]);
});

test("buildings the other way round are not the same buildings", () => {
  const turned = copy();
  turned.built.yours.reversed = true;

  assert.deepEqual(lostParts(full, turned), ["built"]);
});
