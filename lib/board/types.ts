import type { Item } from "@/lib/game/items";
import type { Reinforcement } from "@/lib/game/reinforcements";
import type { TowerUpgrade } from "@/lib/game/tower-upgrades";
import type { Unit } from "@/lib/game/units";

/**
 * One square of the deployment grid. Row 0 is the far edge of the enemy's
 * field.
 */
export type Square = { column: number; row: number };

/** A block of squares, named by its top left one. */
export type Area = Square & { columns: number; rows: number };

export type Flank = Area & {
  side: "left" | "right";
  /** The first round the flank can be deployed to. */
  openRound: number;
};

export type Tower = Area & { kind: "command-center" | "research-center" };

/**
 * A building a match can start a player with beyond the two towers. A player
 * can sell one, which frees its squares.
 */
export type Building = {
  id: string;
  name: string;
  description: string;
  icon: string;
  /**
   * The spot it stands on: the wall has one, and the cannons share the other.
   */
  site: "wall" | "cannon";
  /** How many pieces it is, side by side on its squares. */
  blocks: number;
  hp: number;
  /** The supply a player gets for selling it. */
  sells: number;
  /** How far a cannon fires, in metres. It fires at ground units only. */
  range?: number;
};

/** Where a player's buildings stand, by the spot. */
export type Sites = Record<Building["site"], Area>;

/**
 * A battlefield as one of its players sees it: that player's side and the side
 * across.
 */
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
  /**
   * Where the player's buildings stand. On a field that is the same both
   * ways the game can deal them the other way round, and that is the second.
   */
  sites: Sites[];
  enemySites: Sites[];
  /** Where the teammate's field lies in 2v2, and how many squares away. */
  ally?: { side: "left" | "right"; gap: number };
};

export type Board = {
  id: string;
  name: string;
  /** One for each place a player can have on the board. */
  seats: Seat[];
};

/**
 * Something bought for a whole army: a reinforcement, or a tower upgrade.
 */
export type ArmyPurchase = Reinforcement | TowerUpgrade;

/** What the planner needs to know of a unit. */
export type BoardUnit = Pick<
  Unit,
  | "slug"
  | "name"
  | "thumbnail"
  | "formation"
  | "stats"
  | "levelCost"
  | "techSlots"
  | "techs"
> & {
  /** The items it can carry. */
  items: Item[];
  /** The reinforcements that change it and no other unit. */
  reinforcements: Reinforcement[];
  /** The ids of the army purchases that change how far it reaches. */
  army: string[];
};
