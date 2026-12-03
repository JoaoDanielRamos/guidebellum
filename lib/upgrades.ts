import upgradesData from "@/data/upgrades.json";
import type { Unit } from "@/lib/units";

export type UpgradeCategory =
  | "power"
  | "army"
  | "unit"
  | "support"
  | "equipment";

/** A reinforcement: a card the game can offer between the rounds of a match. */
export type Upgrade = {
  id: string;
  name: string;
  description: string;
  category: UpgradeCategory;
  /** In supply. Zero is free. */
  cost: number;
  icon: string;
  /** A drawing on a clear background, as opposed to a picture that fills its square. */
  glyph: boolean;
  /** Slug of the one unit the upgrade changes. */
  unit?: string;
  /** The rounds the card can be offered in, where the game limits them. */
  rounds?: { from?: number; until?: number };
};

/** The sections of the page, in order. */
export const CATEGORIES: {
  id: UpgradeCategory;
  label: string;
  summary: string;
}[] = [
  {
    id: "power",
    label: "Battlefield Powers",
    summary: "Abilities the commander uses on the battlefield.",
  },
  {
    id: "army",
    label: "Army Upgrades",
    summary: "Changes to every unit, or to a whole class of them.",
  },
  {
    id: "unit",
    label: "Unit Upgrades",
    summary: "Changes to one unit. Most trade one strength for another.",
  },
  {
    id: "support",
    label: "Supply and Support",
    summary: "Supply, deployment and devices.",
  },
  {
    id: "equipment",
    label: "Equipment",
    summary: "Items to mount on a unit.",
  },
];

/**
 * Everything on offer in 1v1 and 2v2, grouped by category. Within a category
 * the cheapest come first, except unit upgrades, which follow the unit order.
 */
export const upgrades = upgradesData as Upgrade[];

/** The cards that change this unit and no other. */
export function getUnitUpgrades(unit: Unit): Upgrade[] {
  return upgrades.filter((upgrade) => upgrade.unit === unit.slug);
}
