import type { Board, Seat, Square } from "@/lib/board/types";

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
  /** The ids of the starting lineups. See `MOST_LINEUPS`. */
  lineups: string[];
  /** The ids of its reinforcements: powers and support cards. */
  reinforcements: string[];
};

/** A squad belongs to whoever deploys on the ground it stands on. */
export type Side = "yours" | "enemy";

/** Both sides, the player's own first. */
export const SIDES: Side[] = ["yours", "enemy"];

/** Everything a board can hold: what a link to it opens. */
export type Layout = {
  board: string;
  seat: string;
  squads: Squad[];
  armies: Record<Side, Army>;
  built: Record<Side, Built>;
  yourPlan: YourPlan;
};

/**
 * A layout as it was read, with the board it is on and the seat it is seen
 * from.
 */
export type OpenLayout = Layout & { on: Board; at: Seat };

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
 * The most starting lineups that can be picked for Your Plan. There was no
 * such limit at first, so a board saved with more of them keeps them all.
 */
export const MOST_LINEUPS = 5;

/**
 * The buildings a board started both players with before Update 2.2, by their
 * ids: a Defensive Wall and a Rapid-Fire Cannon. A layout's text and its code
 * leave them unsaid, so they stay these for as long as there are links.
 */
export const STARTING = ["defensive-wall", "rapid-fire-cannon"];

/**
 * The buildings Update 2.2 took out of the game. A board saved before it still
 * shows them, and the planner opens every board without them.
 */
export const GONE = ["anti-armor-cannon", "rapid-fire-cannon"];

/** Whether a player has the buildings a board started with, and no other. */
export function isStarting(ids: string[]): boolean {
  return (
    ids.length === STARTING.length && STARTING.every((id) => ids.includes(id))
  );
}

/**
 * Whether a player's buildings are as a layout leaves them unsaid, the way
 * they stand too.
 */
export function isAsStarted({ ids, reversed }: Built): boolean {
  return isStarting(ids) && !reversed;
}

/** Whether a layout has a building the game no longer has. */
export function hasGone({ built }: Layout): boolean {
  return [...built.yours.ids, ...built.enemy.ids].some((id) =>
    GONE.includes(id),
  );
}

/** The layout without the buildings the game no longer has. */
export function withoutGone<Kept extends Layout>(layout: Kept): Kept {
  const left = ({ ids, reversed }: Built): Built => ({
    ids: ids.filter((id) => !GONE.includes(id)),
    reversed,
  });
  const { yours, enemy } = layout.built;

  return { ...layout, built: { yours: left(yours), enemy: left(enemy) } };
}
