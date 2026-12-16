import itemsData from "@/data/items.json";
import type { Effects } from "@/lib/game/effects";
import type { Unit } from "@/lib/game/units";

export type ItemRequirement =
  | "air"
  | "ground"
  | "melee"
  | "ranged"
  | "small"
  | "medium"
  | "giant"
  | "single"
  | "group";

export type Item = {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: number;
  /** A unit must meet every requirement to equip the item. */
  requires: ItemRequirement[];
  /** The price of the card that gives the item, where the game offers it as one. */
  cost?: number;
  effects?: Effects;
};

export const items = itemsData as Item[];

export function meets(unit: Unit, requirement: ItemRequirement): boolean {
  switch (requirement) {
    case "air":
      return unit.flying;
    case "ground":
      return !unit.flying;
    case "melee":
      return unit.stats.range === "melee";
    case "ranged":
      return unit.stats.range !== "melee";
    case "small":
    case "medium":
    case "giant":
      return unit.size === requirement;
    case "single":
      return unit.stats.unitCount === 1;
    case "group":
      return unit.stats.unitCount > 1;
  }
}

export function canEquip(unit: Unit, item: Item): boolean {
  return (
    unit.canEquipItems &&
    item.requires.every((requirement) => meets(unit, requirement))
  );
}

export function getUnitItems(unit: Unit): Item[] {
  return items.filter((item) => canEquip(unit, item));
}
