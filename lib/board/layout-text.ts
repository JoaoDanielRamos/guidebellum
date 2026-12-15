import type {
  ArmyPurchase,
  Board,
  BoardUnit,
  Building,
} from "@/lib/board/types";
import { timesOf } from "./army-purchases.ts";
import {
  isStarting,
  MOST_SPECIALISTS,
  STARTING,
  type Army,
  type Built,
  type Layout,
  type OpenLayout,
  type Squad,
  type YourPlan,
} from "./layout.ts";
import { areasOf, fitted, overlaps, rebuilt, standing } from "./placement.ts";

/** What a layout is read against. */
export type Catalog = {
  boards: Board[];
  units: Map<string, BoardUnit>;
  /** What can be bought for a whole army. */
  purchases: ArmyPurchase[];
  /** What a match can start a player with, beyond the two towers. */
  buildings: Building[];
  /** The highest level a squad can be. */
  highest: number;
  /** The ids of the specialists Your Plan can name. */
  specialists: string[];
  /** The ids of the starting lineups it can name. */
  lineups: string[];
  /** The ids of the reinforcements it can name: powers and support cards. */
  yourPlanReinforcements: string[];
};

/** The catalog of all the game has for the board. */
export function catalogOf({
  boards,
  units,
  purchases,
  buildings,
  levels,
  specialists,
  lineups,
  yourPlanReinforcements,
}: {
  boards: Board[];
  units: BoardUnit[];
  purchases: ArmyPurchase[];
  buildings: Building[];
  levels: unknown[];
  specialists: { id: string }[];
  lineups: { id: string }[];
  yourPlanReinforcements: { id: string }[];
}): Catalog {
  const idsOf = (list: { id: string }[]) => list.map(({ id }) => id);

  return {
    boards,
    units: new Map(units.map((unit) => [unit.slug, unit])),
    purchases,
    buildings,
    highest: levels.length,
    specialists: idsOf(specialists),
    lineups: idsOf(lineups),
    yourPlanReinforcements: idsOf(yourPlanReinforcements),
  };
}

/**
 * The word a layout's text has for buildings that stand the other way round.
 */
export const REVERSED = "reversed";

/** The word it has for a player with no building left. */
export const UNBUILT = "no-buildings";

/*
 * A layout as text, short enough for a link: the board, the seat, then the
 * squads as `unit.column.row`, with a `t` after a turned one. A squad above
 * level 1 has its level next, and one that carries an item has the item last.
 *
 *   2v2-compact/left/crawler.12.40_marksman.20.44t.3.laser-sights
 *
 * What the two players have beyond their squads follows where there is any,
 * the player's own and then the enemy's: an army purchase by its name, with
 * the times it was taken if more than once, and a unit with its techs and
 * its reinforcements.
 *
 *   .../advanced-targeting-system.2_marksman.range-enhancement/enhanced-range
 *
 * A player's buildings are said only where they are not the ones a board
 * starts with: each by its name, or `no-buildings`. `reversed` says they
 * stand the other way round.
 *
 *   .../defensive-wall_anti-armor-cannon/no-buildings
 *
 * Your Plan comes last, where there is anything in it: its specialists, its
 * starting lineups, then its powers and support cards. The two parts before
 * it are then written even when they are empty.
 *
 *   ...///giant-specialist_marksman-sledgehammer_shield-airdrop.supply-enhancement
 *
 * Everything goes by name, not by number, so a link survives an update that
 * adds a unit or a tech.
 */
export function writeLayout({
  board,
  seat,
  squads,
  armies,
  built,
  yourPlan,
}: Layout): string {
  const parts = squads.map(({ unit, column, row, turned, level = 1, item }) =>
    [
      `${unit}.${column}.${row}${turned ? "t" : ""}`,
      ...(level > 1 ? [level] : []),
      ...(item ? [item] : []),
    ].join("."),
  );
  const yours = writeSide(built.yours, armies.yours);
  const enemy = writeSide(built.enemy, armies.enemy);
  const planned = writeYourPlan(yourPlan);
  // A layout of squads alone reads as it did before there was anything else.
  const beyond = planned
    ? `/${yours}/${enemy}/${planned}`
    : enemy
      ? `/${yours}/${enemy}`
      : yours
        ? `/${yours}`
        : "";

  return `${board}/${seat}/${parts.join("_")}${beyond}`;
}

function writeYourPlan({
  specialists,
  lineups,
  reinforcements,
}: YourPlan): string {
  if (specialists.length + lineups.length + reinforcements.length === 0)
    return "";

  return [
    specialists.join("."),
    lineups.join("."),
    reinforcements.join("."),
  ].join("_");
}

function writeSide(
  { ids, reversed }: Built,
  { purchases, kits }: Army,
): string {
  return [
    ...(isStarting(ids) ? [] : ids.length > 0 ? ids : [UNBUILT]),
    ...(reversed ? [REVERSED] : []),
    ...Object.entries(purchases).flatMap(([id, times]) =>
      times > 1 ? `${id}.${times}` : times === 1 ? id : [],
    ),
    ...Object.entries(kits).flatMap(([unit, { techs, reinforcements }]) =>
      techs.length + reinforcements.length > 0
        ? [unit, ...techs, ...reinforcements].join(".")
        : [],
    ),
  ].join("_");
}

/**
 * Reads a layout back. Text that names no board gives the first one, empty.
 * A squad that names no unit, or that cannot stand where the text puts it, is
 * left out, and so is anything bought that the game does not have, so what
 * comes back can always be drawn.
 *
 * A building the text names takes the squares of a squad. One of the starting
 * buildings that the text leaves unsaid gives way to a squad instead: a link
 * from before the board had buildings keeps every squad it had.
 *
 * Your Plan keeps the names the catalog lists, each once and in the catalog's
 * order, so it has one text however it was put together.
 */
export function readLayout(text: string, catalog: Catalog): OpenLayout {
  const { boards, units, buildings } = catalog;
  const [boardId, seatId, parts = "", yours = "", enemy = "", planned = ""] =
    text.split("/");
  const on = boards.find(({ id }) => id === boardId) ?? boards[0];
  const at = on.seats.find(({ id }) => id === seatId) ?? on.seats[0];
  const armies = {
    yours: readArmy(yours, catalog),
    enemy: readArmy(enemy, catalog),
  };
  const named = fitted(
    at,
    parts.split("_").flatMap((part) => readSquad(part, catalog)),
    units,
  );
  const said = {
    yours: readBuilt(yours, catalog),
    enemy: readBuilt(enemy, catalog),
  };
  const built = rebuilt(
    {
      yours: said.yours ?? { ids: STARTING, reversed: false },
      enemy: said.enemy ?? { ids: STARTING, reversed: false },
    },
    at,
  );

  const inTheWay = areasOf(named, units);
  for (const { building, side, area } of standing(at, built, buildings)) {
    if (!said[side] && inTheWay.some((squad) => overlaps(squad, area))) {
      built[side].ids = built[side].ids.filter((id) => id !== building.id);
    }
  }

  const squads = fitted(
    at,
    named,
    units,
    standing(at, built, buildings).map(({ area }) => area),
  );

  const yourPlan = readYourPlan(planned, catalog);

  return { board: on.id, seat: at.id, squads, armies, built, yourPlan, on, at };
}

function readYourPlan(
  text: string,
  { specialists, lineups, yourPlanReinforcements }: Catalog,
): YourPlan {
  const [first = "", second = "", third = ""] = text.split("_");
  const among = (known: string[], names: string) => {
    const said = new Set(names.split("."));

    return known.filter((id) => said.has(id));
  };

  return {
    specialists: among(specialists, first).slice(0, MOST_SPECIALISTS),
    lineups: among(lineups, second),
    reinforcements: among(yourPlanReinforcements, third),
  };
}

/**
 * The buildings a side's text says a player has, the last one named for a
 * spot, in the order the game lists them. Nothing if it says nothing of them.
 */
function readBuilt(text: string, { buildings }: Catalog): Built | undefined {
  const names = text.split("_");
  const bySite = new Map<string, string>();

  for (const name of names) {
    const building = buildings.find(({ id }) => id === name);
    if (building) bySite.set(building.site, building.id);
  }

  const reversed = names.includes(REVERSED);
  if (bySite.size === 0) {
    if (names.includes(UNBUILT)) return { ids: [], reversed };
    // The starting buildings can stand the other way round as well.
    return reversed ? { ids: STARTING, reversed } : undefined;
  }

  const ids = [...bySite.values()];
  return {
    ids: buildings.flatMap(({ id }) => (ids.includes(id) ? id : [])),
    reversed,
  };
}

function readSquad(part: string, { units, highest }: Catalog): Squad | [] {
  const match =
    /^([a-z0-9-]+)\.(\d{1,3})\.(\d{1,3})(t?)((?:\.[a-z0-9-]+)*)$/.exec(part);
  if (!match) return [];

  const [, unit, column, row, turned, rest] = match;
  // A number is the level, and a name is the item.
  const extras = rest.split(".").slice(1);
  const level = extras
    .map(Number)
    .find((extra) => Number.isInteger(extra) && extra > 1 && extra <= highest);
  const item = extras.find((extra) =>
    units.get(unit)?.items.some(({ id }) => id === extra),
  );

  return {
    unit,
    column: Number(column),
    row: Number(row),
    turned: turned === "t",
    level,
    item,
  };
}

function readArmy(text: string, { units, purchases }: Catalog): Army {
  const army: Army = { purchases: {}, kits: {} };

  for (const part of text.split("_")) {
    const [name, ...rest] = part.split(".");
    const unit = units.get(name);
    const purchase = purchases.find(({ id }) => id === name);

    if (unit) {
      const named = [...new Set(rest)];

      army.kits[unit.slug] = {
        techs: named
          .filter((id) => unit.techs.some((tech) => tech.id === id))
          .slice(0, unit.techSlots),
        reinforcements: named.filter((id) =>
          unit.reinforcements.some((reinforcement) => reinforcement.id === id),
        ),
      };
    } else if (purchase) {
      // Named with no number, it was taken once.
      const times = Math.floor(Number(rest[0] ?? 1)) || 1;

      army.purchases[purchase.id] = Math.min(
        timesOf(purchase),
        Math.max(1, times),
      );
    }
  }

  return army;
}
