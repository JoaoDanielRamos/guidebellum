import codes from "@/data/board-codes.json";
import type { CodeTables } from "@/lib/board-code";
import { faultIn, outgrown } from "@/lib/board-guard";
import { boards, buildings, catalog } from "@/lib/boards";
import { centerUpgrades } from "@/lib/centers";
import { items } from "@/lib/items";
import { lineups, specialists } from "@/lib/openings";
import { timesOf } from "@/lib/placement";
import { units } from "@/lib/units";
import { upgrades } from "@/lib/upgrades";

/** The names a board's code stands for, by their place. See `CodeTables`. */
export const tables: CodeTables = codes;

// A link to a board is only numbers, and these lists say what each one means.
// The build stops when the game has something they do not name, or when they
// no longer mean what they meant for the links already shared, or when the
// game has grown past what a code can say.
const boardUnits = [...catalog.units.values()];
const fault =
  faultIn(tables, {
    boards: boards.map(({ id, seats }) => ({
      id,
      seats: seats.map((seat) => seat.id),
    })),
    units: units.map(({ slug }) => slug),
    items: items.map(({ id }) => id),
    techs: units.flatMap(({ techs }) => techs.map(({ id }) => id)),
    upgrades: [...upgrades, ...centerUpgrades].map(({ id }) => id),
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
    cards: Math.max(...boardUnits.map(({ cards }) => cards.length)),
    times: Math.max(...catalog.upgrades.map(timesOf)),
    units: boardUnits.length,
    upgrades: catalog.upgrades.length,
    specialists: specialists.length,
    lineups: lineups.length,
  });
if (fault) throw new Error(fault);
