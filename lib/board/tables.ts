import codes from "@/data/board-codes.json";
import { timesOf } from "@/lib/board/army-purchases";
import {
  boards,
  boardUnits,
  buildings,
  catalog,
  yourPlanReinforcements,
} from "@/lib/board/boards";
import { unpackLayout, type CodeTables } from "@/lib/board/code";
import { EVERY_PART, lostParts, PARTS } from "@/lib/board/every-part";
import { faultIn, outgrown } from "@/lib/board/guard";
import { MOST_SPECIALISTS, type OpenLayout } from "@/lib/board/layout";
import { readLayout, writeLayout } from "@/lib/board/layout-text";
import { items } from "@/lib/game/items";
import { lineups, specialists } from "@/lib/game/openings";
import { reinforcements } from "@/lib/game/reinforcements";
import { towerUpgrades } from "@/lib/game/tower-upgrades";
import { units } from "@/lib/game/units";

/** The names a board's code stands for, by their place. See `CodeTables`. */
export const tables: CodeTables = codes;

// A link to a board is only numbers, and these lists say what each one means.
// The build stops when the game has something they do not name, or when they
// no longer mean what they meant for the links already shared, or when the
// game has grown past what a code can say.
const fault =
  faultIn(tables, {
    boards: boards.map(({ id, seats }) => ({
      id,
      seats: seats.map((seat) => seat.id),
    })),
    units: units.map(({ slug }) => slug),
    items: items.map(({ id }) => id),
    techs: units.flatMap(({ techs }) => techs.map(({ id }) => id)),
    upgrades: [...reinforcements, ...towerUpgrades].map(({ id }) => id),
    buildings: buildings.map(({ id }) => id),
    specialists: specialists.map(({ id }) => id),
    lineups: lineups.map(({ id }) => id),
  }) ??
  outgrown({
    level: catalog.highest,
    squares: Math.max(
      ...boards.flatMap(({ seats }) =>
        seats.flatMap(({ columns, rows }) => [columns, rows]),
      ),
    ),
    techs: Math.max(...boardUnits.map(({ techs }) => techs.length)),
    reinforcements: Math.max(
      ...boardUnits.map(({ reinforcements }) => reinforcements.length),
    ),
    times: Math.max(...catalog.purchases.map(timesOf)),
    units: boardUnits.length,
    purchases: catalog.purchases.length,
    specialists: specialists.length,
    lineups: lineups.length,
    planned: MOST_SPECIALISTS,
    listed: Math.max(lineups.length, yourPlanReinforcements.length),
  });
if (fault) throw new Error(fault);

/**
 * Opens a board's code the way the planner opens a link: from the code to its
 * text, and from the text to what the game has, so a squad that cannot stand
 * where the code puts it is left out. Nothing for a code that is no board.
 */
export function openCode(code: string): OpenLayout | undefined {
  const packed = unpackLayout(code, tables);

  return packed && readLayout(writeLayout(packed), catalog);
}

// One board holds one of everything a board can hold. Opened like any other,
// it has to come out with all of it: a part the planner drops is a part a
// shared board would lose.
const every = unpackLayout(EVERY_PART, tables);
const opened = openCode(EVERY_PART);
const lost = every && opened ? lostParts(every, opened) : PARTS;
if (lost.length > 0) {
  throw new Error(`The every-part board lost: ${lost.join(", ")}`);
}
