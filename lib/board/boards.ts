import boardsData from "@/data/boards.json";
import { STARTING } from "@/lib/board/layout";
import {
  catalogOf,
  REVERSED,
  UNBUILT,
  type Catalog,
} from "@/lib/board/layout-text";
import { changesReach } from "@/lib/board/reach";
import type {
  ArmyPurchase,
  Board,
  BoardUnit,
  Building,
} from "@/lib/board/types";
import { getUnitItems } from "@/lib/game/items";
import {
  lineupName,
  lineups,
  specialists,
  type Specialist,
} from "@/lib/game/openings";
import {
  getArmyReinforcements,
  getUnitReinforcements,
  reinforcements,
  type Reinforcement,
} from "@/lib/game/reinforcements";
import { getTowerUpgrades, towerUpgrades } from "@/lib/game/tower-upgrades";
import { levels, units, type Level } from "@/lib/game/units";

export const boards = boardsData.boards as Board[];

/** The boards a strategy can be on, in the order they are offered. */
export const boardNames = boards.map(({ id, name }) => ({ id, name }));

/** How many squares across the widest board is. */
export const WIDEST = Math.max(
  ...boards.flatMap(({ seats }) => seats.map(({ columns }) => columns)),
);

/** The wall, then the cannons. */
export const buildings = boardsData.buildings as Building[];

const armyPurchases: ArmyPurchase[] = [
  ...reinforcements.filter(({ category }) => category === "army"),
  ...towerUpgrades,
];

/** Every unit, in the order of the game's collection screen. */
export const boardUnits: BoardUnit[] = units.map((unit) => {
  const reaching = [...getArmyReinforcements(unit), ...getTowerUpgrades(unit)];

  return {
    slug: unit.slug,
    name: unit.name,
    thumbnail: unit.thumbnail,
    formation: unit.formation,
    stats: unit.stats,
    levelCost: unit.levelCost,
    techSlots: unit.techSlots,
    techs: unit.techs,
    items: getUnitItems(unit),
    reinforcements: getUnitReinforcements(unit),
    army: armyPurchases
      .filter(
        (purchase) =>
          changesReach(purchase.effects) &&
          reaching.some(({ id }) => id === purchase.id),
      )
      .map(({ id }) => id),
  };
});

/** What Your Plan shows of a specialist. */
export type YourPlanSpecialist = Pick<
  Specialist,
  "id" | "name" | "description" | "image" | "icon" | "hp"
>;

/** What Your Plan shows of a starting lineup. */
export type YourPlanLineup = {
  id: string;
  /** Its squads in words, as in "3 Hound, 2 Mustang". */
  name: string;
  /** What starting with the lineup adds to the starting HP, or takes from it. */
  hp: number;
  squads: { unit: string; thumbnail: string; count: number }[];
};

/** A Battlefield Power or a support card, as Your Plan shows it. */
export type YourPlanReinforcement = Pick<
  Reinforcement,
  "id" | "name" | "description" | "category" | "cost" | "icon" | "glyph"
>;

/** The specialists Your Plan can name, the ones that leave the most HP first. */
const yourPlanSpecialists: YourPlanSpecialist[] = specialists.map(
  ({ id, name, description, image, icon, hp }) => ({
    id,
    name,
    description,
    image,
    icon,
    hp,
  }),
);

/** The starting lineups Your Plan can name, in the same order. */
export const yourPlanLineups: YourPlanLineup[] = lineups.map(
  ({ id, hp, squads }) => {
    const listed = squads.flatMap(({ unit: slug, count }) => {
      const unit = units.find((one) => one.slug === slug);

      return unit ? { unit: unit.name, thumbnail: unit.thumbnail, count } : [];
    });

    return {
      id,
      hp,
      squads: listed,
      name: lineupName(listed),
    };
  },
);

/** The powers, then the support cards, each in the game's order. */
export const yourPlanReinforcements: YourPlanReinforcement[] = reinforcements
  .filter(({ category }) => category === "power" || category === "support")
  .map(({ id, name, description, category, cost, icon, glyph }) => ({
    id,
    name,
    description,
    category,
    cost,
    icon,
    glyph,
  }));

/** What the planner is handed of the game, to lay out and to buy. */
export type BoardData = {
  boards: Board[];
  units: BoardUnit[];
  /** What can be bought for a whole army. */
  purchases: ArmyPurchase[];
  /** What a match can start a player with beyond the two towers. */
  buildings: Building[];
  /** In ascending order, starting from level 1. */
  levels: Level[];
  /** The specialists Your Plan can name. */
  specialists: YourPlanSpecialist[];
  /** The starting lineups it can name. */
  lineups: YourPlanLineup[];
  /** The reinforcements it can name: powers and support cards. */
  yourPlanReinforcements: YourPlanReinforcement[];
  /** How many metres one side of a grid square is. */
  metres: number;
};

export const boardData: BoardData = {
  boards,
  units: boardUnits,
  purchases: armyPurchases,
  buildings,
  levels,
  specialists: yourPlanSpecialists,
  lineups: yourPlanLineups,
  yourPlanReinforcements,
  metres: boardsData.square,
};

/** What a layout's text is read against. */
export const catalog: Catalog = catalogOf(boardData);

// A layout is written as text in which a unit's techs and reinforcements share
// one list, and a unit, an army purchase and a building share another. Two that
// went by the same name there could not be told apart, so the build stops on a
// pair.
for (const { name, techs, reinforcements } of boardUnits) {
  const shared = reinforcements.find((reinforcement) =>
    techs.some(({ id }) => id === reinforcement.id),
  );
  if (shared) {
    throw new Error(
      `${name} has a tech and a reinforcement called "${shared.id}"`,
    );
  }
}

const named = [
  ...boardUnits.map(({ slug }) => slug),
  ...armyPurchases.map(({ id }) => id),
  ...buildings.map(({ id }) => id),
  REVERSED,
  UNBUILT,
];
const twice = named.find((name, index) => named.indexOf(name) !== index);
if (twice) {
  throw new Error(`Two things on a side of the board are called "${twice}"`);
}

// A board saved before Update 2.2 starts with buildings the code names. Each has
// to stay in data/boards.json, the cannon the game no longer has with them, and
// no two can be for the same spot.
const starting = STARTING.map((id) => {
  const building = buildings.find((other) => other.id === id);
  if (!building) throw new Error(`No building is called "${id}"`);

  return building.site;
});
if (new Set(starting).size !== starting.length) {
  throw new Error("Two of the starting buildings stand on the same spot");
}
