import assert from "node:assert/strict";
import { test } from "node:test";
import { roomAbove } from "../../lib/board/placement.ts";

const CRAWLER = { column: 10, row: 20, columns: 5, rows: 2 };

test("a squad with nothing right above it has room for a tab", () => {
  assert.equal(roomAbove(CRAWLER, [CRAWLER]), true);
});

test("a squad right under another has no room", () => {
  const above = { column: 8, row: 18, columns: 5, rows: 2 };
  assert.equal(roomAbove(CRAWLER, [CRAWLER, above]), false);
});

test("only the square over the squad's first column counts", () => {
  const overItsEnd = { column: 12, row: 18, columns: 5, rows: 2 };
  const twoRowsUp = { column: 10, row: 17, columns: 5, rows: 2 };
  assert.equal(roomAbove(CRAWLER, [CRAWLER, overItsEnd, twoRowsUp]), true);
});

test("a squad on the board's top row has no room", () => {
  assert.equal(roomAbove({ ...CRAWLER, row: 0 }, []), false);
});
