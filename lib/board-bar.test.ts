import assert from "node:assert/strict";
import { test } from "node:test";
import {
  barOf,
  displayWidth,
  roomBeside,
  ROW,
  textWidth,
  TILE_GAP,
} from "./board-bar.ts";

/** How many pixels the widest row of a bar takes. */
function widest({ size, across }: ReturnType<typeof barOf>): number {
  const most = Math.max(...across);
  return most * size + (most - 1) * TILE_GAP;
}

test("a line of the display type is never taken for narrower than it is drawn", () => {
  // Measured from the typeface at 24 pixels with its letter spacing.
  assert.ok(displayWidth("2V2 COMPACT BOARD", 24) >= 337);
  assert.ok(displayWidth("1V1 BOARD", 24) >= 177.4);
  assert.ok(displayWidth("WWW", 24) >= 90.7);
  assert.ok(displayWidth("MIMIM", 24) >= 98.6);
});

test("nor is it taken for much wider, which would cost the units their room", () => {
  assert.ok(displayWidth("2V2 COMPACT BOARD", 24) <= 337 + 48);
});

test("the same holds for the text type", () => {
  assert.ok(textWidth("22 squads against 16", 26) >= 187);
  assert.ok(textWidth("130 squads against 120", 26) >= 206.4);
  assert.ok(textWidth("22 squads against 16", 26) <= 187 + 50);
});

test("a few units of one side alone are drawn large on one row", () => {
  assert.deepEqual(barOf(400, [7]), { size: 46, rows: 1, across: [7] });
});

test("more of them than fit large are drawn small on one row", () => {
  assert.deepEqual(barOf(400, [9]), { size: 36, rows: 1, across: [9] });
});

test("more than one row takes go on two rows of near the same length", () => {
  assert.deepEqual(barOf(400, [14]), { size: 36, rows: 2, across: [7] });
  assert.deepEqual(barOf(400, [13]), { size: 36, rows: 2, across: [7] });
});

test("more than two rows take fill both rows, and the list says how many are left out", () => {
  assert.deepEqual(barOf(400, [30]), { size: 36, rows: 2, across: [9] });
});

test("two sides have one small row each", () => {
  assert.deepEqual(barOf(400, [8, 12]), { size: 36, rows: 1, across: [8, 9] });
  assert.deepEqual(barOf(400, [2, 3]), { size: 36, rows: 1, across: [2, 3] });
});

test("no row is ever wider than the room it was given", () => {
  for (let room = 36; room <= 700; room += 7) {
    for (let kinds = 1; kinds <= 33; kinds++) {
      for (const sides of [[kinds], [kinds, 5], [3, kinds]]) {
        const bar = barOf(room, sides);

        assert.ok(widest(bar) <= room, `${room} pixels, ${sides}`);
        assert.ok(bar.across.every((count) => count >= 1));
        assert.equal(bar.across.length, sides.length);
      }
    }
  }
});

test("room for less than one unit still shows one", () => {
  assert.deepEqual(barOf(10, [4]), { size: 36, rows: 2, across: [1] });
});

test("the row above a 2v2 Compact half has room for its name beside the units", () => {
  // The row holds the site's name, the units, then the board's name.
  const name = displayWidth("2V2 COMPACT BOARD", 24);

  for (let kinds = 1; kinds <= 33; kinds++) {
    const units = widest(barOf(roomBeside(name), [kinds]));

    assert.ok(ROW.brand + ROW.before + units + ROW.after + name <= ROW.wide);
  }
});
