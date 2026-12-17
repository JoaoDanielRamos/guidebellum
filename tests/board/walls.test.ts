import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Board } from "@/lib/board/types";
import { wallOf, WALL } from "../../lib/board/walls.ts";

const { boards }: { boards: Board[] } = JSON.parse(
  readFileSync(new URL("../../data/boards.json", import.meta.url), "utf8"),
);

const seatOf = (board: string, seat: string) =>
  boards.find(({ id }) => id === board)!.seats.find(({ id }) => id === seat)!;

const up = (reversed: boolean) => ({ ids: [WALL], reversed });

test("a wall has a left and a right spot, for both players", () => {
  for (const side of ["yours", "enemy"] as const) {
    const { spots } = wallOf(seatOf("1v1", "solo"), side, up(false));

    assert.deepEqual(
      spots.map(({ name }) => name),
      ["Left", "Right"],
    );
    assert.ok(spots[0].area.column < spots[1].area.column);
  }
});

test("a wall is on the spot its way round says", () => {
  const solo = seatOf("1v1", "solo");

  assert.equal(wallOf(solo, "yours", up(false)).spot.name, "Right");
  assert.equal(wallOf(solo, "yours", up(true)).spot.name, "Left");
});

test("a wall that is down keeps the spot it comes back to", () => {
  const down = { ids: [], reversed: true };
  const wall = wallOf(seatOf("1v1", "solo"), "enemy", down);

  assert.equal(wall.isUp, false);
  assert.equal(wall.spot.name, "Left");
});

test("a field that is not the same both ways has one spot", () => {
  for (const seat of ["left", "right"]) {
    const { spots, spot } = wallOf(
      seatOf("2v2-compact", seat),
      "yours",
      up(false),
    );

    assert.deepEqual(
      spots.map(({ name }) => name),
      ["On"],
    );
    assert.equal(spot, spots[0]);
  }
});
