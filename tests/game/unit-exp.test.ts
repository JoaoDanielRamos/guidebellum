import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { expAt } from "../../lib/game/unit-exp.ts";

type Listed = {
  slug: string;
  stats: { unitCount: number };
  levelExp: number[];
  killExp: number[];
};

const units: Listed[] = JSON.parse(readFileSync("data/units.json", "utf8"));
const highest: number = JSON.parse(
  readFileSync("data/levels.json", "utf8"),
).length;

const of = (slug: string) => {
  const unit = units.find((one) => one.slug === slug);
  assert.ok(unit, slug);

  return { ...unit, unitCount: unit.stats.unitCount };
};

test("a squad's EXP is for the step up from its level, and for all its units", () => {
  const crawler = of("crawler");

  assert.deepEqual(expAt(crawler, 1), { toNext: 450, whenKilled: 96, each: 4 });
  assert.deepEqual(expAt(crawler, 5), {
    toNext: 2345,
    whenKilled: 864,
    each: 36,
  });
});

test("a unit that stands alone has no EXP for each", () => {
  assert.deepEqual(expAt(of("marksman"), 1), {
    toNext: 650,
    whenKilled: 100,
    each: undefined,
  });
});

test("there is no next level after the highest", () => {
  assert.deepEqual(expAt(of("marksman"), highest), {
    toNext: undefined,
    whenKilled: 1700,
    each: undefined,
  });
  assert.equal(expAt(of("crawler"), highest).toNext, undefined);
});

test("every unit has its EXP for every level, and it grows with the level", () => {
  const rising = (list: number[]) =>
    list.every((value, at) => at === 0 || value > list[at - 1]);

  for (const { slug, levelExp, killExp } of units) {
    assert.equal(levelExp.length, highest - 1, slug);
    assert.equal(killExp.length, highest, slug);
    assert.ok(rising(levelExp) && rising(killExp), slug);
    assert.ok(
      [...levelExp, ...killExp].every(
        (value) => Number.isInteger(value) && value > 0,
      ),
      slug,
    );
  }
});
