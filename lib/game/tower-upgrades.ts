import towerUpgradesData from "@/data/centers.json";
import type { Center } from "@/lib/game/centers";
import type { Effects } from "@/lib/game/effects";
import { meets, type ItemRequirement } from "@/lib/game/items";
import type { Unit } from "@/lib/game/units";

/**
 * A tower upgrade: something bought at the Research Center or the Command
 * Center that changes the stats of a commander's units. The powers, the
 * supply and the recruiting the two centers also sell are not here.
 */
export type TowerUpgrade = {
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

export const towerUpgrades = towerUpgradesData as TowerUpgrade[];

/** The tower upgrades that reach this unit. */
export function getTowerUpgrades(unit: Unit): TowerUpgrade[] {
  return towerUpgrades.filter((upgrade) =>
    (upgrade.requires ?? []).every((requirement) => meets(unit, requirement)),
  );
}
