import boardsData from "@/data/boards.json";
import {
  centerUpgrades,
  getCenterUpgrades,
  type CenterUpgrade,
} from "@/lib/centers";
import { getUnitItems, type Item } from "@/lib/items";
import { changesReach } from "@/lib/reach";
import { units, type Unit } from "@/lib/units";
import {
  getArmyUpgrades,
  getUnitUpgrades,
  upgrades,
  type Upgrade,
} from "@/lib/upgrades";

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

/**
 * Something bought for a whole army that changes how far its units reach: a
 * reinforcement card, or an upgrade from one of the two centers.
 */
export type ArmyUpgrade = Upgrade | CenterUpgrade;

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
  /** Of the items it can carry, the ones that change its reach. */
  items: Item[];
  /** Of the cards that change it and no other unit, the ones that change its reach. */
  cards: Upgrade[];
  /** The ids of the army upgrades that reach it. */
  army: string[];
};

/** How many metres one side of a grid square is. */
export const SQUARE: number = boardsData.square;

export const boards = boardsData.boards as Board[];

export const armyUpgrades: ArmyUpgrade[] = [
  ...upgrades.filter(({ category }) => category === "army"),
  ...centerUpgrades,
].filter(({ effects }) => changesReach(effects));

/** Every unit, in the order of the game's collection screen. */
export const boardUnits: BoardUnit[] = units.map((unit) => {
  const reaching = [...getArmyUpgrades(unit), ...getCenterUpgrades(unit)];

  return {
    slug: unit.slug,
    name: unit.name,
    thumbnail: unit.thumbnail,
    formation: unit.formation,
    stats: unit.stats,
    levelCost: unit.levelCost,
    techSlots: unit.techSlots,
    techs: unit.techs,
    items: getUnitItems(unit).filter(({ effects }) => changesReach(effects)),
    cards: getUnitUpgrades(unit).filter(({ effects }) => changesReach(effects)),
    army: armyUpgrades
      .filter((upgrade) => reaching.some(({ id }) => id === upgrade.id))
      .map(({ id }) => id),
  };
});

// A layout is written as text in which a unit's techs and cards share one
// list, and a unit and an army upgrade share another. Two that went by the
// same name there could not be told apart, so the build stops on a pair.
for (const { slug, name, techs, cards } of boardUnits) {
  const shared = cards.find((card) => techs.some(({ id }) => id === card.id));
  if (shared) {
    throw new Error(`${name} has a tech and a card called "${shared.id}"`);
  }
  if (armyUpgrades.some(({ id }) => id === slug)) {
    throw new Error(`An army upgrade is called "${slug}", as a unit is`);
  }
}
