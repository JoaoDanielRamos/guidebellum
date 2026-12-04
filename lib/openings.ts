import openingsData from "@/data/openings.json";
import type { Effects } from "@/lib/effects";
import { meets, type ItemRequirement } from "@/lib/items";
import type { Unit } from "@/lib/units";

export type Mode = "1v1" | "2v2";

export type Specialist = {
  id: string;
  name: string;
  description: string;
  /** Card artwork, 324x338. */
  image: string;
  /** The specialist's portrait, a square. */
  icon: string;
  /** What picking the specialist adds to the starting HP, or takes from it. */
  hp: number;
  /** What the specialist changes on a unit, where it changes its stats or prices. */
  effects?: Effects;
  /** With effects that do not reach every unit: the slugs of the units they reach. */
  units?: string[];
  /** With effects: what a unit must be for them to reach it. */
  requires?: ItemRequirement[];
};

export type Lineup = {
  id: string;
  /** What starting with the lineup adds to the starting HP, or takes from it. */
  hp: number;
  /** The squads the lineup deploys, by unit slug. */
  squads: { unit: string; count: number }[];
};

/** The HP a player has before the specialist and the lineup change it. */
export const baseHp: Record<Mode, number> = openingsData.baseHp;

/**
 * The specialists a match can open with, the ones that leave the most HP
 * first, as the lineups are. Those that change it alike keep the game's order.
 */
export const specialists = [...(openingsData.specialists as Specialist[])].sort(
  (a, b) => b.hp - a.hp,
);

/** The specialists that change this unit's stats or prices. */
export function getUnitSpecialists(unit: Unit): Specialist[] {
  return specialists.filter((specialist) => {
    if (!specialist.effects) return false;
    if (specialist.units) return specialist.units.includes(unit.slug);

    return (specialist.requires ?? []).every((requirement) =>
      meets(unit, requirement),
    );
  });
}

/** The starting lineups, the ones that leave the most HP first. */
export const lineups: Lineup[] = [...openingsData.lineups].sort(
  (a, b) => b.hp - a.hp,
);
