import assert from "node:assert/strict";
import { test } from "node:test";
import { firstOf } from "../../lib/game/centers.ts";
import { withoutOrphans } from "../../lib/board/army-purchases.ts";

test("a II names the I it is bought after", () => {
  assert.equal(firstOf("attack-enhancement-ii"), "attack-enhancement");
  assert.equal(firstOf("defense-enhancement-ii"), "defense-enhancement");
});

test("a tower upgrade that needs no other names none", () => {
  assert.equal(firstOf("enhanced-range"), undefined);
  assert.equal(firstOf("attack-enhancement"), undefined);
  assert.equal(firstOf("no-such-upgrade"), undefined);
});

test("a II goes when its I is gone", () => {
  assert.deepEqual(
    withoutOrphans({ "attack-enhancement-ii": 1, "high-mobility": 1 }),
    { "high-mobility": 1 },
  );
  assert.deepEqual(
    withoutOrphans({ "attack-enhancement": 0, "attack-enhancement-ii": 1 }),
    { "attack-enhancement": 0 },
  );
});

test("a II stays while its I is there", () => {
  assert.deepEqual(
    withoutOrphans({ "attack-enhancement": 1, "attack-enhancement-ii": 1 }),
    { "attack-enhancement": 1, "attack-enhancement-ii": 1 },
  );
});

test("what needs no other purchase is left as it is", () => {
  const bought = { "advanced-targeting-system": 3, "defense-enhancement": 1 };

  assert.deepEqual(withoutOrphans(bought), bought);
  assert.deepEqual(withoutOrphans({}), {});
});
