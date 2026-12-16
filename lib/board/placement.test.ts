import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { BoardUnit } from "@/lib/board/boards";
import {
  NO_PLAN,
  readLayout,
  writeLayout,
  type Catalog,
  type Plan,
} from "./placement.ts";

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
  cards: [],
  army: [],
} as unknown as BoardUnit;

const fake: Catalog = {
  boards,
  units: new Map([[crawler.slug, crawler]]),
  upgrades: [],
  buildings,
  highest: 9,
  specialists: ["a-specialist", "b-specialist", "c-specialist", "d-specialist"],
  lineups: ["x-y", "y-z"],
  planCards: ["shield-airdrop", "supply-enhancement"],
};

const one = readLayout("1v1/solo/crawler.10.32", fake);
const plan: Plan = {
  specialists: ["a-specialist"],
  lineups: ["x-y"],
  cards: ["shield-airdrop", "supply-enhancement"],
};

test("a layout with no plan is written as before", () => {
  assert.equal(writeLayout({ ...one, plan: NO_PLAN }), "1v1/solo/crawler.10.32");
});

test("a plan is the sixth part", () => {
  assert.equal(
    writeLayout({ ...one, plan }),
    "1v1/solo/crawler.10.32///a-specialist_x-y_shield-airdrop.supply-enhancement",
  );
});

test("reading keeps known names once, in the catalog's order, three specialists at most", () => {
  const read = readLayout(
    "1v1/solo/crawler.10.32///d-specialist.a-specialist.zz.b-specialist.c-specialist.a-specialist_y-z.x-y.y-z_supply-enhancement.nuke.shield-airdrop",
    fake,
  );

  assert.deepEqual(read.plan, {
    specialists: ["a-specialist", "b-specialist", "c-specialist"],
    lineups: ["x-y", "y-z"],
    cards: ["shield-airdrop", "supply-enhancement"],
  });
});

test("text from before plans reads with an empty plan", () => {
  assert.deepEqual(readLayout("1v1/solo/crawler.10.32", fake).plan, NO_PLAN);
});

test("a plan survives its own text", () => {
  const read = readLayout(writeLayout({ ...one, plan }), fake);

  assert.equal(writeLayout(read), writeLayout({ ...one, plan }));
});
