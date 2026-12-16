import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { lineupTable } from "../../lib/board/lineup-table.ts";

const lineup = (...units: string[]) => ({
  id: units.join("+"),
  squads: units.map((unit) => ({ unit })),
});
const ids = (cells: ({ id: string } | null)[]) =>
  cells.map((cell) => cell?.id ?? null);

test("the lineups are laid out by the unit they open with and the one that goes with it", () => {
  const table = lineupTable(
    [
      lineup("fang", "tarantula"),
      lineup("crawler", "tarantula"),
      lineup("fang", "mustang"),
      lineup("crawler", "mustang"),
    ],
    ["crawler", "fang", "mustang", "tarantula"],
  );

  assert.deepEqual(table.columns, ["mustang", "tarantula"]);
  assert.deepEqual(
    table.rows.map(({ unit }) => unit),
    ["crawler", "fang"],
  );
  assert.deepEqual(ids(table.rows[0].cells), [
    "crawler+mustang",
    "crawler+tarantula",
  ]);
  assert.deepEqual(ids(table.rows[1].cells), [
    "fang+mustang",
    "fang+tarantula",
  ]);
  assert.deepEqual(table.rest, []);
});

test("a pair the game does not have leaves its place empty", () => {
  const table = lineupTable(
    [lineup("crawler", "mustang"), lineup("fang", "tarantula")],
    ["crawler", "fang", "mustang", "tarantula"],
  );

  assert.deepEqual(ids(table.rows[0].cells), ["crawler+mustang", null]);
  assert.deepEqual(ids(table.rows[1].cells), [null, "fang+tarantula"]);
});

test("a unit the order does not name comes after those it does", () => {
  const table = lineupTable(
    [lineup("new", "other"), lineup("crawler", "mustang")],
    ["crawler", "mustang"],
  );

  assert.deepEqual(
    table.rows.map(({ unit }) => unit),
    ["crawler", "new"],
  );
  assert.deepEqual(table.columns, ["mustang", "other"]);
});

test("a lineup with no place in the table is not left out", () => {
  const alone = lineup("crawler");
  const three = lineup("crawler", "fang", "mustang");
  const again = lineup("crawler", "mustang");
  const table = lineupTable(
    [lineup("crawler", "mustang"), alone, three, again],
    ["crawler", "fang", "mustang"],
  );

  assert.deepEqual(ids(table.rows[0].cells), ["crawler+mustang"]);
  assert.deepEqual(table.rest, [alone, three, again]);
});

test("every starting lineup of the game has a place in the table", () => {
  const { lineups } = JSON.parse(readFileSync("data/openings.json", "utf8"));
  const units = JSON.parse(readFileSync("data/units.json", "utf8"));
  const order = (Array.isArray(units) ? units : units.units).map(
    ({ slug }: { slug: string }) => slug,
  );
  const table = lineupTable<{ id: string; squads: { unit: string }[] }>(
    lineups,
    order,
  );
  const placed = table.rows.flatMap(({ cells }) => cells.filter(Boolean));

  assert.deepEqual(table.rest, []);
  assert.equal(placed.length, lineups.length);
  assert.equal(new Set(placed).size, lineups.length);
  // The units a lineup opens with are the first of the game's list, in order.
  assert.deepEqual(
    table.rows.map(({ unit }) => unit),
    order.slice(0, table.rows.length),
  );
});
