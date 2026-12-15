import type { BoardUnit } from "@/lib/board/types";
import type { LayoutPart } from "../board/every-part.ts";
import {
  isStarting,
  type Built,
  type Layout,
  type OpenLayout,
  type Side,
  type Squad,
} from "../board/layout.ts";
import { sideOf } from "../board/placement.ts";
import type { Center } from "../game/centers.ts";

/** One unit of an army: its squads counted, and what all of them share. */
export type UnitLine = {
  /** The unit's slug. */
  unit: string;
  count: number;
  /** The level of each squad, the highest first. */
  levels: number[];
  /** What the squads cost together, as the planner counts supply. */
  supply: number;
  /** The ids of the unit's tech. */
  techs: string[];
};

/**
 * What one unit gets: its own reinforcements, and the items its squads carry.
 */
export type RecommendedForUnit = {
  unit: string;
  reinforcements: string[];
  /** Each item once, however many squads carry it. */
  items: string[];
};

/** Everything a strategy's page shows, as its board's layout holds it. */
export type StrategyParts = {
  board: string;
  yours: { units: UnitLine[]; built: Built };
  /** Nothing where the author left the enemy's side as the board starts it. */
  enemy: {
    units: UnitLine[];
    built: Built;
    /** The reinforcements of its units. */
    reinforcements: string[];
    items: string[];
    /** How many times each purchase for the whole army was made. */
    army: Record<string, number>;
  } | null;
  specialists: string[];
  lineups: string[];
  /** What the player means to take, beyond the squads and their tech. */
  recommended: {
    /** A row for each of the player's units that gets something. */
    units: RecommendedForUnit[];
    /** The army's reinforcements, with how many times each was taken. */
    army: Record<string, number>;
    research: string[];
    command: string[];
    powers: string[];
    support: string[];
  };
};

/** What the parts are read against. */
export type PartsData = {
  units: Map<string, BoardUnit>;
  /** The tower upgrades, in the game's order. */
  towerUpgrades: { id: string; center: Center }[];
  /** The category of each reinforcement, by its id. */
  categories: Map<string, string>;
};

/** A layout with the seat it is seen from, which says whose each squad is. */
type Seated = Layout & Pick<OpenLayout, "at">;

/** What squads cost together. A level and an item are not counted. */
export function supplyOf(squads: Squad[], units: PartsData["units"]): number {
  return squads.reduce(
    (sum, squad) => sum + (units.get(squad.unit)?.stats.cost ?? 0),
    0,
  );
}

function squadsOf(layout: Seated, side: Side): Squad[] {
  return layout.squads.filter((squad) => sideOf(layout.at, squad) === side);
}

/** What was bought at least once, with how many times. */
function bought(purchases: Record<string, number>): [string, number][] {
  return Object.entries(purchases).filter(([, times]) => times > 0);
}

function once(ids: string[]): string[] {
  return [...new Set(ids)];
}

/**
 * A side's units, the one most was spent on first, and of two that cost the
 * same the one with more squads. Tech and reinforcements belong to a unit and
 * not to a squad, so the ones of a unit with no squad left on the board are not
 * here: the planner shows them nowhere either.
 */
function linesOf(layout: Seated, side: Side, data: PartsData) {
  const byUnit = new Map<string, Squad[]>();
  for (const squad of squadsOf(layout, side)) {
    byUnit.set(squad.unit, [...(byUnit.get(squad.unit) ?? []), squad]);
  }

  return [...byUnit]
    .map(([unit, squads]) => {
      const kit = layout.armies[side].kits[unit];

      return {
        line: {
          unit,
          count: squads.length,
          levels: squads.map(({ level = 1 }) => level).sort((a, b) => b - a),
          supply: supplyOf(squads, data.units),
          techs: kit?.techs ?? [],
        } satisfies UnitLine,
        reinforcements: kit?.reinforcements ?? [],
        items: once(squads.flatMap(({ item }) => item ?? [])),
      };
    })
    .sort(
      (a, b) => b.line.supply - a.line.supply || b.line.count - a.line.count,
    );
}

/**
 * Whether the author left the enemy's side alone: no squad on it, nothing
 * bought for its army, and its buildings as the board starts them.
 */
export function isEnemyUntouched(layout: Seated): boolean {
  const { ids, reversed } = layout.built.enemy;

  return (
    squadsOf(layout, "enemy").length === 0 &&
    bought(layout.armies.enemy.purchases).length === 0 &&
    isStarting(ids) &&
    !reversed
  );
}

/** What a strategy's page shows of a layout. */
export function partsOf(layout: Seated, data: PartsData): StrategyParts {
  const yours = linesOf(layout, "yours", data);
  const theirs = linesOf(layout, "enemy", data);
  const mine = bought(layout.armies.yours.purchases);
  const towerUpgrades = new Set(data.towerUpgrades.map(({ id }) => id));
  const from = (center: Center) =>
    data.towerUpgrades
      .filter((one) => one.center === center)
      .flatMap(({ id }) => (mine.some(([taken]) => taken === id) ? id : []));
  const picked = (category: string) =>
    layout.yourPlan.reinforcements.filter(
      (id) => data.categories.get(id) === category,
    );

  return {
    board: layout.board,
    yours: { units: yours.map(({ line }) => line), built: layout.built.yours },
    enemy: isEnemyUntouched(layout)
      ? null
      : {
          units: theirs.map(({ line }) => line),
          built: layout.built.enemy,
          reinforcements: once(
            theirs.flatMap(({ reinforcements }) => reinforcements),
          ),
          items: once(theirs.flatMap(({ items }) => items)),
          army: Object.fromEntries(bought(layout.armies.enemy.purchases)),
        },
    specialists: layout.yourPlan.specialists,
    lineups: layout.yourPlan.lineups,
    recommended: {
      units: yours.flatMap(({ line, reinforcements, items }) =>
        reinforcements.length + items.length > 0
          ? { unit: line.unit, reinforcements, items }
          : [],
      ),
      army: Object.fromEntries(mine.filter(([id]) => !towerUpgrades.has(id))),
      research: from("research"),
      command: from("command"),
      powers: picked("power"),
      support: picked("support"),
    },
  };
}

/** What a row of a list shows of a strategy's board. */
export type RowParts = {
  /**
   * The player's units, the one most was spent on first, and no more than a
   * row has room for: its slug, its squads and the highest level among them.
   */
  units: { unit: string; count: number; level: number }[];
  specialists: string[];
};

/** How many of a strategy's units a row shows. The first three are its strips. */
export const ROW_UNITS = 4;

/** The little of a strategy's parts that a row of a list shows. */
export function rowPartsOf(parts: StrategyParts): RowParts {
  return {
    units: parts.yours.units
      .slice(0, ROW_UNITS)
      .map(({ unit, count, levels }) => ({ unit, count, level: levels[0] })),
    specialists: parts.specialists,
  };
}

/**
 * The parts a strategy has nothing in, by the names `lib/board/every-part.ts`
 * gives them. The board with one of everything has to come out with none.
 */
export function missingParts(parts: StrategyParts): LayoutPart[] {
  const { yours, enemy, recommended } = parts;
  const lines = [...yours.units, ...(enemy?.units ?? [])];
  const changed = ({ ids, reversed }: Built) => !isStarting(ids) || reversed;

  // One for every part, so a new part cannot be left out of the count.
  const has: Record<LayoutPart, boolean> = {
    squads: lines.length > 0,
    levels: lines.some(({ levels }) => levels.some((level) => level > 1)),
    items: recommended.units.some(({ items }) => items.length > 0),
    "yours.techs": yours.units.some(({ techs }) => techs.length > 0),
    "yours.reinforcements": recommended.units.some(
      (unit) => unit.reinforcements.length > 0,
    ),
    "yours.purchases":
      Object.keys(recommended.army).length +
        recommended.research.length +
        recommended.command.length >
      0,
    "enemy.techs": (enemy?.units ?? []).some(({ techs }) => techs.length > 0),
    "enemy.reinforcements": (enemy?.reinforcements ?? []).length > 0,
    "enemy.items": (enemy?.items ?? []).length > 0,
    "enemy.purchases": Object.keys(enemy?.army ?? {}).length > 0,
    built: changed(yours.built) || (enemy !== null && changed(enemy.built)),
    "yourPlan.specialists": parts.specialists.length > 0,
    "yourPlan.lineups": parts.lineups.length > 0,
    "yourPlan.reinforcements":
      recommended.powers.length + recommended.support.length > 0,
  };

  return (Object.keys(has) as LayoutPart[]).filter((name) => !has[name]);
}
