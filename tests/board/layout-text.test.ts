import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { BoardUnit } from "@/lib/board/types";
import {
  readLayout,
  writeLayout,
  type Catalog,
} from "../../lib/board/layout-text.ts";
import {
  EMPTY_YOUR_PLAN,
  MOST_LINEUPS,
  type YourPlan,
} from "../../lib/board/layout.ts";

const { boards, buildings }: Pick<Catalog, "boards" | "buildings"> = JSON.parse(
  readFileSync(new URL("../../data/boards.json", import.meta.url), "utf8"),
);

/** A Crawler as far as a layout's text goes: its name and the squares a squad takes up. */
const crawler = {
  slug: "crawler",
  formation: { footprint: { columns: 5, rows: 2 } },
  techSlots: 0,
  techs: [],
  items: [],
  reinforcements: [],
  army: [],
} as unknown as BoardUnit;

const fake: Catalog = {
  boards,
  units: new Map([[crawler.slug, crawler]]),
  purchases: [],
  buildings,
  highest: 9,
  specialists: ["a-specialist", "b-specialist", "c-specialist", "d-specialist"],
  lineups: ["x-y", "y-z"],
  yourPlanReinforcements: ["shield-airdrop", "supply-enhancement"],
};

const one = readLayout("1v1/solo/crawler.10.32", fake);
const yourPlan: YourPlan = {
  specialists: ["a-specialist"],
  lineups: ["x-y"],
  reinforcements: ["shield-airdrop", "supply-enhancement"],
};

test("a layout with nothing in Your Plan is written as before", () => {
  assert.equal(
    writeLayout({ ...one, yourPlan: EMPTY_YOUR_PLAN }),
    "1v1/solo/crawler.10.32",
  );
});

test("Your Plan is the sixth part", () => {
  assert.equal(
    writeLayout({ ...one, yourPlan }),
    "1v1/solo/crawler.10.32///a-specialist_x-y_shield-airdrop.supply-enhancement",
  );
});

test("reading keeps known names once, in the catalog's order, three specialists at most", () => {
  const read = readLayout(
    "1v1/solo/crawler.10.32///d-specialist.a-specialist.zz.b-specialist.c-specialist.a-specialist_y-z.x-y.y-z_supply-enhancement.nuke.shield-airdrop",
    fake,
  );

  assert.deepEqual(read.yourPlan, {
    specialists: ["a-specialist", "b-specialist", "c-specialist"],
    lineups: ["x-y", "y-z"],
    reinforcements: ["shield-airdrop", "supply-enhancement"],
  });
});

test("a board saved with more lineups than can be picked today keeps them", () => {
  const lineups = Array.from(
    { length: MOST_LINEUPS + 2 },
    (_, at) => `x-${at}`,
  );
  const read = readLayout(`1v1/solo/crawler.10.32///_${lineups.join(".")}_`, {
    ...fake,
    lineups,
  });

  assert.deepEqual(read.yourPlan.lineups, lineups);
});

test("text from before Your Plan reads with an empty one", () => {
  assert.deepEqual(
    readLayout("1v1/solo/crawler.10.32", fake).yourPlan,
    EMPTY_YOUR_PLAN,
  );
});

test("Your Plan survives its own text", () => {
  const read = readLayout(writeLayout({ ...one, yourPlan }), fake);

  assert.equal(writeLayout(read), writeLayout({ ...one, yourPlan }));
});
