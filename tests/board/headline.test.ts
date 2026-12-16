import assert from "node:assert/strict";
import { test } from "node:test";
import { described, headline } from "../../lib/board/headline.ts";

test("a shared board is called by its board's name alone", () => {
  assert.equal(headline("1v1"), "1v1 Board");
  assert.equal(headline("2v2 Compact"), "2v2 Compact Board");
});

test("in words, a board with both armies says how many squads face how many", () => {
  assert.equal(described("1v1", 22, 16), "1v1 Board: 22 squads against 16");
  assert.equal(described("2v2", 2, 1), "2v2 Board: 2 squads against 1");
});

test("in words, a board with one army says how many squads it has", () => {
  assert.equal(described("2v2 Compact", 21, 0), "2v2 Compact Board: 21 squads");
  assert.equal(described("1v1", 0, 5), "1v1 Board: 5 squads");
});

test("one squad is a squad", () => {
  assert.equal(described("1v1", 1, 0), "1v1 Board: 1 squad");
  assert.equal(described("1v1", 0, 1), "1v1 Board: 1 squad");
  assert.equal(described("1v1", 1, 3), "1v1 Board: 1 squad against 3");
});
