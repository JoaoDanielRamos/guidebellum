import reinforcementsData from "@/data/upgrades.json";
import type { Effects } from "@/lib/game/effects";
import { meets, type ItemRequirement } from "@/lib/game/items";
import type { Unit } from "@/lib/game/units";

export type ReinforcementCategory =
  "power" | "army" | "unit" | "support" | "equipment";

/** A reinforcement: a card the game can offer between the rounds of a match. */
export type Reinforcement = {
  id: string;
  name: string;
  description: string;
  category: ReinforcementCategory;
  /** In supply. Zero is free. */
  cost: number;
  /**
   * The game's level of the card. It colours the card, and prices the ones
   * that have no price of their own.
   */
  tier: 1 | 2 | 3 | 4;
  icon: string;
  /** A drawing on a clear background, as opposed to a picture that fills its square. */
  glyph: boolean;
  /** The larger picture the game puts on the card's face. */
  art: string;
  /** Set where that picture is a painting. The rest are drawings on a clear background. */
  painted?: boolean;
  /** Slug of the one unit the reinforcement changes. */
  unit?: string;
  /** For an army upgrade that does not reach every unit: the slugs of the ones it does. */
  units?: string[];
  /** For an army upgrade: what a unit must be for the upgrade to reach it. */
  requires?: ItemRequirement[];
  effects?: Effects;
  /** For a power: the rounds before it can be used again. */
  cooldown?: number;
  /** Set on a card that can be taken more than once in a match. */
  repeatable?: boolean;
  /** The rounds the card can be offered in, where the game limits them. */
  rounds?: { from?: number; until?: number };
};

/** The sections of the page, in order. */
export const CATEGORIES: {
  id: ReinforcementCategory;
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
export const reinforcements = reinforcementsData as Reinforcement[];

/** The cards that change this unit and no other. */
export function getUnitReinforcements(unit: Unit): Reinforcement[] {
  return reinforcements.filter(
    (reinforcement) => reinforcement.unit === unit.slug,
  );
}

/** The army upgrades that change this unit along with others. */
export function getArmyReinforcements(unit: Unit): Reinforcement[] {
  return reinforcements.filter((reinforcement) => {
    if (reinforcement.category !== "army") return false;
    // Room for a second item is no use to a unit that cannot carry a first.
    if (reinforcement.effects?.itemSlots && !unit.canEquipItems) return false;
    if (reinforcement.units) return reinforcement.units.includes(unit.slug);

    return (reinforcement.requires ?? []).every((requirement) =>
      meets(unit, requirement),
    );
  });
}
