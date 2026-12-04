import boardsData from "@/data/boards.json";
import { units, type Unit } from "@/lib/units";

/** One square of the deployment grid. Row 0 is the far edge of the enemy's field. */
export type Square = { column: number; row: number };

/** A block of squares, named by its top left one. */
export type Area = Square & { columns: number; rows: number };

export type Flank = Area & {
  side: "left" | "right";
  /** The first round the flank can be deployed to. */
  openRound: number;
};

export type Tower = Area & { kind: "command-center" | "research-center" };

/** A battlefield as one of its players sees it: that player's side and the side across. */
export type Seat = {
  id: string;
  columns: number;
  rows: number;
  /** The player's own half. */
  field: Area;
  /** The half across from it, where the enemy deploys. */
  enemy: Area;
  /** Strips beside the enemy's half, where the player deploys. */
  flanks: Flank[];
  /** Strips beside the player's own half, where the enemy deploys. */
  enemyFlanks: Flank[];
  /** The player's two core buildings, left to right. */
  towers: Tower[];
  /** The enemy's two, on the enemy's half. */
  enemyTowers: Tower[];
  /** Where the teammate's field lies in 2v2, and how many squares away. */
  ally?: { side: "left" | "right"; gap: number };
};

export type Board = {
  id: string;
  name: string;
  /** One for each place a player can have on the board. */
  seats: Seat[];
};

/** What the planner needs to know of a unit. */
export type BoardUnit = Pick<Unit, "slug" | "name" | "thumbnail" | "formation"> & {
  cost: number;
  /** Metres, or "melee". */
  range: Unit["stats"]["range"];
};

/** How many metres one side of a grid square is. */
export const SQUARE: number = boardsData.square;

export const boards = boardsData.boards as Board[];

/** Every unit, in the order of the game's collection screen. */
export const boardUnits: BoardUnit[] = units.map(
  ({ slug, name, thumbnail, formation, stats }) => ({
    slug,
    name,
    thumbnail,
    formation,
    cost: stats.cost,
    range: stats.range,
  }),
);
