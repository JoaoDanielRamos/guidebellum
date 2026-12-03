import openingsData from "@/data/openings.json";

export type Mode = "1v1" | "2v2";

export type Specialist = {
  id: string;
  name: string;
  description: string;
  /** Card artwork, 324x338. */
  image: string;
  /** What picking the specialist adds to the starting HP, or takes from it. */
  hp: number;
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

/** The specialists a match can open with, in the game's order. */
export const specialists: Specialist[] = openingsData.specialists;

/** The starting lineups, the ones that leave the most HP first. */
export const lineups: Lineup[] = [...openingsData.lineups].sort(
  (a, b) => b.hp - a.hp,
);
