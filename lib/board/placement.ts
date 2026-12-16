import type {
  Area,
  ArmyPurchase,
  Board,
  BoardUnit,
  Building,
  Seat,
  Square,
} from "@/lib/board/boards";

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

/**
 * The tech and the reinforcements of one unit. Every squad of the unit has
 * them.
 */
export type Kit = { techs: string[]; reinforcements: string[] };

/** What a player has bought beyond the squads themselves. */
export type Army = {
  /** How many times each purchase for the whole army was taken, by its id. */
  purchases: Record<string, number>;
  /** By the slug of the unit. */
  kits: Record<string, Kit>;
};

/** The buildings a player has standing, beyond the two towers. */
export type Built = {
  /** The ids of the buildings, one to a spot at most. */
  ids: string[];
  /** Set where they stand the other way round, on a seat that has both ways. */
  reversed: boolean;
};

/**
 * What a player means to take that has no place on the board. Nothing here
 * has an order: the game deals its cards at random between rounds.
 */
export type YourPlan = {
  /** The ids of the specialists, `MOST_SPECIALISTS` at most. */
  specialists: string[];
  /** The ids of the starting lineups. */
  lineups: string[];
  /** The ids of its reinforcements: powers and support cards. */
  reinforcements: string[];
};

export type Layout = {
  board: string;
  seat: string;
  squads: Squad[];
  armies: Record<Side, Army>;
  built: Record<Side, Built>;
  yourPlan: YourPlan;
};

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

export const NO_ARMIES: Record<Side, Army> = {
  yours: { purchases: {}, kits: {} },
  enemy: { purchases: {}, kits: {} },
};

export const EMPTY_YOUR_PLAN: YourPlan = {
  specialists: [],
  lineups: [],
  reinforcements: [],
};

/** The most specialists Your Plan can name. */
export const MOST_SPECIALISTS = 3;

/**
 * The buildings a board starts both players with, by their ids: a Defensive
 * Wall and a Rapid-Fire Cannon. A layout's text leaves them unsaid.
 */
export const STARTING = ["defensive-wall", "rapid-fire-cannon"];

/** The word a layout's text has for buildings that stand the other way round. */
export const REVERSED = "reversed";

/** The word it has for a player with no building left. */
export const UNBUILT = "no-buildings";

/** Whether a player has the buildings a board starts with, and no other. */
export function isStarting(ids: string[]): boolean {
  return (
    ids.length === STARTING.length && STARTING.every((id) => ids.includes(id))
  );
}

/**
 * The most times one army purchase can be taken on the board. The game sets no
 * limit to a card it offers again. This one keeps the count to one digit.
 */
export const MOST_TIMES = 9;

/** How many times an army purchase can be taken. */
export function timesOf(purchase: ArmyPurchase): number {
  return "repeatable" in purchase && purchase.repeatable ? MOST_TIMES : 1;
}

/** What tells one squad on a board from another: no two share a top left square. */
export function squadKey({ column, row }: Square): string {
  return `${column}.${row}`;
}

/** As much of a unit as says what ground a squad of it takes up. */
export type Shaped = Pick<BoardUnit, "formation">;

/** The squares a squad of this unit takes up, turned or not. */
export function footprintOf(
  unit: Shaped,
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
    ...seat.flanks.map((area): Part => ({
      name: `flank-${area.side}`,
      side: "yours",
      area,
    })),
    { name: "enemy-field", side: "enemy", area: seat.enemy },
    ...seat.enemyFlanks.map((area): Part => ({
      name: `enemy-flank-${area.side}`,
      side: "enemy",
      area,
    })),
  ];
}

/** Whose squad the one with its top left on `square` is. */
export function sideOf(seat: Seat, square: Square): Side {
  const part = partsOf(seat).find(({ area }) => contains(area, square));
  return part?.side ?? "yours";
}

/** A building where it stands on a seat. */
export type Standing = { building: Building; side: Side; area: Area };

/** The buildings that stand on a seat, the player's and then the enemy's. */
export function standing(
  seat: Seat,
  built: Record<Side, Built>,
  buildings: Building[],
): Standing[] {
  return (["yours", "enemy"] as const).flatMap((side) => {
    const ways = side === "yours" ? seat.sites : seat.enemySites;
    const sites = (built[side].reversed && ways[1]) || ways[0];

    return built[side].ids.flatMap((id) => {
      const building = buildings.find((other) => other.id === id);
      return building ? { building, side, area: sites[building.site] } : [];
    });
  });
}

/**
 * The same buildings on another seat. One whose field is not the same both
 * ways has a single way for them to stand.
 */
export function rebuilt(
  built: Record<Side, Built>,
  seat: Seat,
  { mirrored = false } = {},
): Record<Side, Built> {
  const on = (side: Side, ways: unknown[]): Built => ({
    ...built[side],
    reversed: ways.length > 1 && built[side].reversed !== mirrored,
  });

  return {
    yours: on("yours", seat.sites),
    enemy: on("enemy", seat.enemySites),
  };
}

/**
 * Whether a squad can stand on `area`: wholly on one field or one flank, off
 * the towers and off the squares already `taken`, by a squad or a building.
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
    for (
      let column = field.column;
      column < field.column + field.columns;
      column++
    ) {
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
export function readLayout(
  text: string,
  catalog: Catalog,
): Layout & { on: Board; at: Seat } {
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
 * The squads that can stand on a seat together, clear of the squares that
 * are `blocked` by a building, each checked against the ones before it.
 */
export function fitted(
  seat: Seat,
  squads: Squad[],
  unitsBySlug: Map<string, BoardUnit>,
  blocked: Area[] = [],
): Squad[] {
  const kept: Squad[] = [];

  for (const squad of squads) {
    if (settle(seat, kept, unitsBySlug, squad, blocked)) kept.push(squad);
  }

  return kept;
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

/** The squares each squad stands on. */
export function areasOf(
  squads: Squad[],
  unitsBySlug: Map<string, Shaped>,
): Area[] {
  return squads.flatMap((squad) => {
    const unit = unitsBySlug.get(squad.unit);
    return unit ? { ...squad, ...footprintOf(unit, squad.turned) } : [];
  });
}

/** How far a group of squads is moved: columns to the right and rows down. */
export type Shift = { columns: number; rows: number };

/**
 * The squads of a group where a move puts them, each with whether it can
 * stand there. A group moves as one, so the move stands only if every one of
 * them can: one in the way is enough to keep the whole group where it was.
 * The group does not get in its own way, since all of it moves together.
 */
export function shifted(
  seat: Seat,
  squads: Squad[],
  keys: string[],
  unitsBySlug: Map<string, Shaped>,
  { columns, rows }: Shift,
  blocked: Area[] = [],
): { from: Squad; to: Squad; free: boolean }[] {
  const others = squads.filter((squad) => !keys.includes(squadKey(squad)));
  const taken = [...areasOf(others, unitsBySlug), ...blocked];

  return squads.flatMap((from) => {
    const unit = unitsBySlug.get(from.unit);
    if (!unit || !keys.includes(squadKey(from))) return [];

    const to = { ...from, column: from.column + columns, row: from.row + rows };
    const free = isFree(seat, taken, {
      ...to,
      ...footprintOf(unit, to.turned),
    });
    return { from, to, free };
  });
}

/**
 * The nearest move one way that the whole group can make, past whatever is
 * in the way of any squad of it. Nothing if the group cannot go that way.
 */
export function nextShift(
  seat: Seat,
  squads: Squad[],
  keys: string[],
  unitsBySlug: Map<string, BoardUnit>,
  [right, down]: [number, number],
  blocked: Area[] = [],
): Shift | undefined {
  const most = right === 0 ? seat.rows : seat.columns;

  for (let step = 1; step < most; step++) {
    const shift = { columns: right * step, rows: down * step };
    const moved = shifted(seat, squads, keys, unitsBySlug, shift, blocked);
    if (moved.length > 0 && moved.every(({ free }) => free)) return shift;
  }
}

/** Whether `squad` can join `others` on the seat, clear of the `blocked` squares. */
export function settle(
  seat: Seat,
  others: Squad[],
  unitsBySlug: Map<string, BoardUnit>,
  squad: Squad,
  blocked: Area[] = [],
): boolean {
  const unit = unitsBySlug.get(squad.unit);
  if (!unit) return false;

  return isFree(seat, [...areasOf(others, unitsBySlug), ...blocked], {
    ...squad,
    ...footprintOf(unit, squad.turned),
  });
}
