import boardsData from "@/data/boards.json";
import {
  centerUpgrades,
  getCenterUpgrades,
  type CenterUpgrade,
} from "@/lib/centers";
import { getUnitItems, type Item } from "@/lib/items";
import { lineups, specialists } from "@/lib/openings";
import {
  REVERSED,
  STARTING,
  UNBUILT,
  type Catalog,
} from "@/lib/placement";
import { changesReach } from "@/lib/reach";
import { levels, units, type Unit } from "@/lib/units";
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

/**
 * A building a match can start a player with beyond the two towers. A player
 * can sell one, which frees its squares.
 */
export type Building = {
  id: string;
  name: string;
  description: string;
  icon: string;
  /** The spot it stands on: the wall has one, and the cannons share the other. */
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

/** The wall, then the cannons. */
export const buildings = boardsData.buildings as Building[];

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

/** What a layout's text is read against, where there is no page to hand it over. */
export const catalog: Catalog = {
  boards,
  units: new Map(boardUnits.map((unit) => [unit.slug, unit])),
  upgrades: armyUpgrades,
  buildings,
  highest: levels.length,
  specialists: specialists.map(({ id }) => id),
  lineups: lineups.map(({ id }) => id),
  planCards: upgrades
    .filter(({ category }) => category === "power" || category === "support")
    .map(({ id }) => id),
};

// A layout is written as text in which a unit's techs and cards share one
// list, and a unit, an army upgrade and a building share another. Two that
// went by the same name there could not be told apart, so the build stops on
// a pair.
for (const { name, techs, cards } of boardUnits) {
  const shared = cards.find((card) => techs.some(({ id }) => id === card.id));
  if (shared) {
    throw new Error(`${name} has a tech and a card called "${shared.id}"`);
  }
}

const named = [
  ...boardUnits.map(({ slug }) => slug),
  ...armyUpgrades.map(({ id }) => id),
  ...buildings.map(({ id }) => id),
  REVERSED,
  UNBUILT,
];
const twice = named.find((name, index) => named.indexOf(name) !== index);
if (twice) {
  throw new Error(`Two things on a side of the board are called "${twice}"`);
}

// A board starts with buildings the code names. Each has to be one the game
// has, and no two can be for the same spot.
const starting = STARTING.map((id) => {
  const building = buildings.find((other) => other.id === id);
  if (!building) throw new Error(`No building is called "${id}"`);

  return building.site;
});
if (new Set(starting).size !== starting.length) {
  throw new Error("Two of the starting buildings stand on the same spot");
}
