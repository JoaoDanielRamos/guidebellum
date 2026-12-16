import centersData from "@/data/centers.json";
import type { Effects } from "@/lib/game/effects";
import { meets, type ItemRequirement } from "@/lib/game/items";
import type { Unit } from "@/lib/game/units";

export type Center = "research" | "command";

/**
 * Something bought at the Research Center or the Command Center that changes
 * the stats of a commander's units. The powers, the supply and the recruiting
 * the two centers also sell are not here.
 */
export type CenterUpgrade = {
  id: string;
  name: string;
  description: string;
  center: Center;
  /** In supply. */
  cost: number;
  icon: string;
  /** The id of the upgrade that has to be bought before this one. */
  after?: string;
  /** What a unit must be for the upgrade to reach it. */
  requires?: ItemRequirement[];
  effects: Effects;
};

export const centerUpgrades = centersData as CenterUpgrade[];

/** The center upgrades that reach this unit. */
export function getCenterUpgrades(unit: Unit): CenterUpgrade[] {
  return centerUpgrades.filter((upgrade) =>
    (upgrade.requires ?? []).every((requirement) => meets(unit, requirement)),
  );
}
