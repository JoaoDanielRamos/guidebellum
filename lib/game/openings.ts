import openingsData from "@/data/openings.json";
import type { Effects } from "@/lib/game/effects";
import { meets, type Item, type ItemRequirement } from "@/lib/game/items";
import type { Stat } from "@/lib/game/stats";
import type { Unit } from "@/lib/game/units";

export type Mode = "1v1" | "2v2";

/** A Battlefield Power a specialist hands out, which need not be one the game deals as a card. */
export type GrantedPower = {
  kind: "power";
  name: string;
  description: string;
  icon: string;
  /** The rounds before it can be used again. */
  cooldown?: number;
  /** The round it comes in. */
  round: number;
};

/** Something a specialist hands out during the match. Its description only names it. */
export type Grant =
  | GrantedPower
  /** A free squad of a unit, by slug, at a rank, in a round. */
  | { kind: "unit"; unit: string; rank: number; round: number }
  /** One of these items at random, by id, at the start of each round. */
  | { kind: "items"; items: string[] };

export type Specialist = {
  id: string;
  name: string;
  description: string;
  /** Card artwork, 324x338. */
  image: string;
  /** The specialist's portrait, a square. */
  icon: string;
  /** The portrait again at 72x72, as a list row draws it. */
  face: string;
  /** What picking the specialist adds to the starting HP, or takes from it. */
  hp: number;
  /** What the specialist changes on a unit, where it changes its stats or prices. */
  effects?: Effects;
  /** With effects that do not reach every unit: the slugs of the units they reach. */
  units?: string[];
  /** With effects: what a unit must be for them to reach it. */
  requires?: ItemRequirement[];
  /** The powers, squads and items the specialist hands out. */
  gives?: Grant[];
};

export type Lineup = {
  id: string;
  /** What starting with the lineup adds to the starting HP, or takes from it. */
  hp: number;
  /** The squads the lineup deploys, by unit slug. */
  squads: { unit: string; count: number }[];
};

/** What the specialists page shows of an item a specialist hands out. */
export type GiftItem = Pick<Item, "id" | "name" | "description" | "icon">;

/** What a specialist hands out, with the unit or the items spelled out. */
export type Gift =
  | GrantedPower
  | { kind: "unit"; unit: SquadUnit; rank: number; round: number }
  | { kind: "items"; items: GiftItem[] };

/** What the specialists page shows of a specialist. */
export type OpeningSpecialist = Pick<
  Specialist,
  "id" | "name" | "description" | "image" | "hp"
> & { gives: Gift[] };

/** What the specialists page shows of a unit that a lineup deploys. */
export type SquadUnit = Pick<
  Unit,
  "slug" | "name" | "subname" | "thumbnail"
> & {
  /** How many units a squad of it has. */
  size: number;
  /** The rows of the unit's panel that a tooltip has room for. */
  stats: { key: Stat["key"]; label: string; value: string }[];
};

export type LineupSquad = { unit: SquadUnit; count: number };

/** A starting lineup with its squads spelled out. */
export type OpeningLineup = Omit<Lineup, "squads"> & {
  /** Its squads in words, as in "3 Hound, 2 Mustang". */
  name: string;
  squads: LineupSquad[];
};

/** A lineup's squads in words, as in "3 Hound, 2 Mustang". */
export function lineupName(squads: { unit: string; count: number }[]): string {
  return squads.map(({ unit, count }) => `${count} ${unit}`).join(", ");
}

/** The specialist and the lineup one player opens with, by id. */
export type OpeningPick = { specialist: string; lineup: string };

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
