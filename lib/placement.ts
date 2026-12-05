import type {
  Area,
  ArmyUpgrade,
  Board,
  BoardUnit,
  Seat,
  Square,
} from "@/lib/boards";

/** One squad set down on a board, named by its top left square. */
export type Squad = Square & {
  unit: string;
  /** Turned a quarter from the way the game deals the squad. */
  turned: boolean;
  /** Counted from 1, and left out at 1. */
  level?: number;
  /** The id of the item the squad carries. */
  item?: string;
};

/** The tech and the cards of one unit. Every squad of the unit has them. */
export type Kit = { techs: string[]; cards: string[] };

/** What a player has bought beyond the squads themselves. */
export type Army = {
  /** How many times each upgrade for the whole army was taken, by its id. */
  upgrades: Record<string, number>;
  /** By the slug of the unit. */
  kits: Record<string, Kit>;
};

export type Layout = {
  board: string;
  seat: string;
  squads: Squad[];
  armies: Record<Side, Army>;
};

/** What a layout is read against. */
export type Catalog = {
  boards: Board[];
  units: Map<string, BoardUnit>;
  /** What can be bought for a whole army. */
  upgrades: ArmyUpgrade[];
  /** The highest level a squad can be. */
  highest: number;
};

export const NO_ARMIES: Record<Side, Army> = {
  yours: { upgrades: {}, kits: {} },
  enemy: { upgrades: {}, kits: {} },
};

/**
 * The most times one army upgrade can be taken on the board. The game sets no
 * limit to a card it offers again. This one keeps the count to one digit.
 */
export const MOST_TIMES = 9;

/** How many times an army upgrade can be taken. */
export function timesOf(upgrade: ArmyUpgrade): number {
  return "repeatable" in upgrade && upgrade.repeatable ? MOST_TIMES : 1;
}

/** What tells one squad on a board from another: no two share a top left square. */
export function squadKey({ column, row }: Square): string {
  return `${column}.${row}`;
}

/** The squares a squad of this unit takes up, turned or not. */
export function footprintOf(
  unit: BoardUnit,
  turned: boolean,
): { columns: number; rows: number } {
  const { columns, rows } = unit.formation.footprint;
  return turned ? { columns: rows, rows: columns } : { columns, rows };
}

export function contains(outer: Area, { column, row }: Square): boolean {
  return (
    column >= outer.column &&
    column < outer.column + outer.columns &&
    row >= outer.row &&
    row < outer.row + outer.rows
  );
}

function overlaps(a: Area, b: Area): boolean {
  return (
    a.column < b.column + b.columns &&
    b.column < a.column + a.columns &&
    a.row < b.row + b.rows &&
    b.row < a.row + a.rows
  );
}

function within(outer: Area, inner: Area): boolean {
  return (
    contains(outer, inner) &&
    inner.column + inner.columns <= outer.column + outer.columns &&
    inner.row + inner.rows <= outer.row + outer.rows
  );
}

/** A squad belongs to whoever deploys on the ground it stands on. */
export type Side = "yours" | "enemy";

type Part = { name: string; side: Side; area: Area };

/**
 * Every part of a seat a squad can stand on: a field or a flank. A part has
 * the same name on every seat that has it.
 */
function partsOf(seat: Seat): Part[] {
  return [
    { name: "field", side: "yours", area: seat.field },
    ...seat.flanks.map(
      (area): Part => ({ name: `flank-${area.side}`, side: "yours", area }),
    ),
    { name: "enemy-field", side: "enemy", area: seat.enemy },
    ...seat.enemyFlanks.map(
      (area): Part => ({ name: `enemy-flank-${area.side}`, side: "enemy", area }),
    ),
  ];
}

/** Whose squad the one with its top left on `square` is. */
export function sideOf(seat: Seat, square: Square): Side {
  const part = partsOf(seat).find(({ area }) => contains(area, square));
  return part?.side ?? "yours";
}

/**
 * Whether a squad can stand on `area`: wholly on one field or one flank, off
 * the towers and off the squares already `taken`.
 */
export function isFree(seat: Seat, taken: Area[], area: Area): boolean {
  return (
    partsOf(seat).some((part) => within(part.area, area)) &&
    ![...seat.towers, ...seat.enemyTowers, ...taken].some((other) =>
      overlaps(other, area),
    )
  );
}

/**
 * The nearest place a block can stand going one way from where it is, past
 * whatever is in the way: a squad, a tower or the ground between two parts.
 */
export function nextFree(
  seat: Seat,
  taken: Area[],
  area: Area,
  [right, down]: [number, number],
): Square | undefined {
  for (
    let column = area.column + right, row = area.row + down;
    column >= 0 && row >= 0 && column < seat.columns && row < seat.rows;
    column += right, row += down
  ) {
    if (isFree(seat, taken, { ...area, column, row })) return { column, row };
  }
}

/** The first free place for a block of this size, from the front of the player's field. */
export function firstFree(
  seat: Seat,
  taken: Area[],
  size: { columns: number; rows: number },
): Square | undefined {
  const { field } = seat;

  for (let row = field.row; row < field.row + field.rows; row++) {
    for (let column = field.column; column < field.column + field.columns; column++) {
      if (isFree(seat, taken, { column, row, ...size })) return { column, row };
    }
  }
}

/**
 * The same squads on another seat. Each keeps its place within its own part
 * of the board, counted from that part's top left. A squad on a flank the
 * other seat lacks is left out.
 */
export function carried(squads: Squad[], from: Seat, to: Seat): Squad[] {
  const homes = partsOf(from);
  const targets = partsOf(to);

  return squads.flatMap((squad) => {
    const home = homes.find(({ area }) => contains(area, squad));
    const target = home && targets.find(({ name }) => name === home.name);
    if (!home || !target) return [];

    return {
      ...squad,
      column: squad.column - home.area.column + target.area.column,
      row: squad.row - home.area.row + target.area.row,
    };
  });
}

/** The same squads seen from the other side of the board. */
export function mirrored(
  squads: Squad[],
  seat: Seat,
  unitsBySlug: Map<string, BoardUnit>,
): Squad[] {
  return squads.flatMap((squad) => {
    const unit = unitsBySlug.get(squad.unit);
    if (!unit) return [];

    const { columns } = footprintOf(unit, squad.turned);
    return { ...squad, column: seat.columns - squad.column - columns };
  });
}

/*
 * A layout as text, short enough for a link: the board, the seat, then the
 * squads as `unit.column.row`, with a `t` after a turned one. A squad above
 * level 1 has its level next, and one that carries an item has the item last.
 *
 *   2v2-compact/left/crawler.12.40_marksman.20.44t.3.laser-sights
 *
 * What the two players have bought follows where there is any, the player's
 * own and then the enemy's: an army upgrade by its name, with the times it
 * was taken if more than once, and a unit with its techs and its cards.
 *
 *   .../advanced-targeting-system.2_marksman.range-enhancement/enhanced-range
 *
 * Everything goes by name, not by number, so a link survives a patch that
 * adds a unit or a tech.
 */
export function writeLayout({ board, seat, squads, armies }: Layout): string {
  const parts = squads.map(({ unit, column, row, turned, level = 1, item }) =>
    [
      `${unit}.${column}.${row}${turned ? "t" : ""}`,
      ...(level > 1 ? [level] : []),
      ...(item ? [item] : []),
    ].join("."),
  );
  const yours = writeArmy(armies.yours);
  const enemy = writeArmy(armies.enemy);
  // A layout with nothing bought reads as it did before anything could be.
  const bought = enemy ? `/${yours}/${enemy}` : yours ? `/${yours}` : "";

  return `${board}/${seat}/${parts.join("_")}${bought}`;
}

function writeArmy({ upgrades, kits }: Army): string {
  return [
    ...Object.entries(upgrades).flatMap(([id, times]) =>
      times > 1 ? `${id}.${times}` : times === 1 ? id : [],
    ),
    ...Object.entries(kits).flatMap(([unit, { techs, cards }]) =>
      techs.length + cards.length > 0
        ? [unit, ...techs, ...cards].join(".")
        : [],
    ),
  ].join("_");
}

/**
 * Reads a layout back. Text that names no board gives the first one, empty.
 * A squad that names no unit, or that cannot stand where the text puts it, is
 * left out, and so is anything bought that the game does not have, so what
 * comes back can always be drawn.
 */
export function readLayout(
  text: string,
  catalog: Catalog,
): Layout & { on: Board; at: Seat } {
  const { boards, units } = catalog;
  const [boardId, seatId, parts = "", yours = "", enemy = ""] = text.split("/");
  const on = boards.find(({ id }) => id === boardId) ?? boards[0];
  const at = on.seats.find(({ id }) => id === seatId) ?? on.seats[0];
  const squads = fitted(
    at,
    parts.split("_").flatMap((part) => readSquad(part, catalog)),
    units,
  );
  const armies = {
    yours: readArmy(yours, catalog),
    enemy: readArmy(enemy, catalog),
  };

  return { board: on.id, seat: at.id, squads, armies, on, at };
}

/** The squads that can stand on a seat together, each checked against the ones before it. */
export function fitted(
  seat: Seat,
  squads: Squad[],
  unitsBySlug: Map<string, BoardUnit>,
): Squad[] {
  const kept: Squad[] = [];

  for (const squad of squads) {
    if (settle(seat, kept, unitsBySlug, squad)) kept.push(squad);
  }

  return kept;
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

function readArmy(text: string, { units, upgrades }: Catalog): Army {
  const army: Army = { upgrades: {}, kits: {} };

  for (const part of text.split("_")) {
    const [name, ...rest] = part.split(".");
    const unit = units.get(name);
    const upgrade = upgrades.find(({ id }) => id === name);

    if (unit) {
      const named = [...new Set(rest)];

      army.kits[unit.slug] = {
        techs: named
          .filter((id) => unit.techs.some((tech) => tech.id === id))
          .slice(0, unit.techSlots),
        cards: named.filter((id) => unit.cards.some((card) => card.id === id)),
      };
    } else if (upgrade) {
      // Named with no number, it was taken once.
      const times = Math.floor(Number(rest[0] ?? 1)) || 1;

      army.upgrades[upgrade.id] = Math.min(
        timesOf(upgrade),
        Math.max(1, times),
      );
    }
  }

  return army;
}

/** The squares each squad stands on. */
export function areasOf(
  squads: Squad[],
  unitsBySlug: Map<string, BoardUnit>,
): Area[] {
  return squads.flatMap((squad) => {
    const unit = unitsBySlug.get(squad.unit);
    return unit ? { ...squad, ...footprintOf(unit, squad.turned) } : [];
  });
}

/** Whether `squad` can join `others` on the seat. */
export function settle(
  seat: Seat,
  others: Squad[],
  unitsBySlug: Map<string, BoardUnit>,
  squad: Squad,
): boolean {
  const unit = unitsBySlug.get(squad.unit);
  if (!unit) return false;

  return isFree(seat, areasOf(others, unitsBySlug), {
    ...squad,
    ...footprintOf(unit, squad.turned),
  });
}
