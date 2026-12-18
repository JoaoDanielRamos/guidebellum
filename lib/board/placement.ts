import type {
  Area,
  BoardUnit,
  Building,
  Seat,
  Sites,
  Square,
  Tower,
} from "@/lib/board/types";
import { SIDES, type Built, type Side, type Squad } from "./layout.ts";

/** What tells one squad on a board from another: no two share a top left square. */
export function squadKey({ column, row }: Square): string {
  return `${column}.${row}`;
}

/**
 * Whether the square right above a squad's first column is free, out of what
 * stands on the board, so a tab can sit there.
 */
export function roomAbove({ column, row }: Square, taken: Area[]): boolean {
  return (
    row > 0 && !taken.some((area) => contains(area, { column, row: row - 1 }))
  );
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

/** Whether two blocks share a square. */
export function overlaps(a: Area, b: Area): boolean {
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

/** A field or a flank, with whoever deploys on it. */
export type Ground = { name: string; side: Side; flank: boolean; area: Area };

/**
 * Every ground of a seat a squad can stand on, the enemy's half first. One
 * has the same name on every seat that has it.
 */
export function groundsOf(seat: Seat): Ground[] {
  return [
    { name: "enemy-field", side: "enemy", flank: false, area: seat.enemy },
    ...seat.flanks.map((area): Ground => ({
      name: `flank-${area.side}`,
      side: "yours",
      flank: true,
      area,
    })),
    { name: "field", side: "yours", flank: false, area: seat.field },
    ...seat.enemyFlanks.map((area): Ground => ({
      name: `enemy-flank-${area.side}`,
      side: "enemy",
      flank: true,
      area,
    })),
  ];
}

/** Whose squad the one with its top left on `square` is. */
export function sideOf(seat: Seat, square: Square): Side {
  const ground = groundsOf(seat).find(({ area }) => contains(area, square));
  return ground?.side ?? "yours";
}

/** The squads of one side, out of all that stand on a seat. */
export function squadsOn(
  { at, squads }: { at: Seat; squads: Squad[] },
  side: Side,
): Squad[] {
  return squads.filter((squad) => sideOf(at, squad) === side);
}

/**
 * One side's half of a seat: its field, its two towers, and the ways its
 * buildings can stand.
 */
export function halfOf(
  seat: Seat,
  side: Side,
): { field: Area; towers: Tower[]; sites: Sites[] } {
  return side === "yours"
    ? { field: seat.field, towers: seat.towers, sites: seat.sites }
    : { field: seat.enemy, towers: seat.enemyTowers, sites: seat.enemySites };
}

/** A building where it stands on a seat. */
export type Standing = { building: Building; side: Side; area: Area };

/** The buildings that stand on a seat, the player's and then the enemy's. */
export function standing(
  seat: Seat,
  built: Record<Side, Built>,
  buildings: Building[],
): Standing[] {
  return SIDES.flatMap((side) => {
    const { sites: ways } = halfOf(seat, side);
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
  const on = (side: Side): Built => ({
    ...built[side],
    reversed:
      halfOf(seat, side).sites.length > 1 && built[side].reversed !== mirrored,
  });

  return { yours: on("yours"), enemy: on("enemy") };
}

/**
 * Whether a squad can stand on `area`: wholly on one field or one flank, off
 * the towers and off the squares already `taken`, by a squad or a building.
 */
export function isFree(seat: Seat, taken: Area[], area: Area): boolean {
  return (
    groundsOf(seat).some((ground) => within(ground.area, area)) &&
    ![...seat.towers, ...seat.enemyTowers, ...taken].some((other) =>
      overlaps(other, area),
    )
  );
}

/**
 * The nearest place a block can stand going one way from where it is, past
 * whatever is in the way: a squad, a tower or what lies between two grounds.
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
 * The same squads on another seat. Each keeps its place within its own
 * ground, counted from that ground's top left. A squad on a flank the
 * other seat lacks is left out.
 */
export function carried(squads: Squad[], from: Seat, to: Seat): Squad[] {
  const homes = groundsOf(from);
  const targets = groundsOf(to);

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
