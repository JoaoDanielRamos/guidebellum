import levelsData from "@/data/levels.json";
import matchupsData from "@/data/matchups.json";
import tagsData from "@/data/tags.json";
import unitsData from "@/data/units.json";
import type { Effects } from "@/lib/effects";

export type Tech = {
  id: string;
  name: string;
  cost: number;
  description: string;
  icon: string;
  /** Part of the loadout the game gives the unit to start with. */
  default: boolean;
  effects?: Effects;
};

/** What a unit's HP and attack are multiplied by at a level. */
export type Level = {
  level: number;
  hp: number;
  attack: number;
};

export type UnitStats = {
  cost: number;
  hp: number;
  /** Metres per second. */
  speed: number;
  attack: number;
  /** Metres. */
  splashRange: number;
  /** Seconds between attacks. */
  attackInterval: number;
  /** Metres, or "melee". */
  range: number | "melee";
  target: "ground" | "all";
  unitCount: number;
};

export type Unit = {
  slug: string;
  name: string;
  subname: string;
  description: string;
  size: "small" | "medium" | "giant";
  flying: boolean;
  canEquipItems: boolean;
  /** Tall card artwork, 340x724. */
  image: string;
  /** Square portrait, 174x174. */
  thumbnail: string;
  formation: {
    image: string;
    width: number;
    height: number;
    /** Squares of the deployment grid the squad takes up. */
    footprint: { columns: number; rows: number };
  };
  /** `tech` is set when the unit only gains the tag with that tech equipped. */
  tags: { id: string; tech?: string }[];
  stats: UnitStats;
  /** The price of one level, in supply. It is the same for every level. */
  levelCost: number;
  /** How many techs the unit can have at once. */
  techSlots: number;
  /** In display order, see `compareTechs`. */
  techs: Tech[];
};

export type Tag = {
  id: string;
  name: string;
  description: string;
  icon: string;
};

export type UnitTag = Tag & { tech?: string };

// How many units have each tech.
const techSpread = new Map<string, number>();
for (const { techs } of unitsData) {
  for (const { id } of techs) {
    techSpread.set(id, (techSpread.get(id) ?? 0) + 1);
  }
}

/**
 * Techs that several units share come first, the most widespread leading, so
 * Range Enhancement sits in the same place on every unit that has it. Techs
 * only one unit has follow in the game's order.
 */
function compareTechs(a: Tech, b: Tech): number {
  const spreadA = techSpread.get(a.id) ?? 1;
  const spreadB = techSpread.get(b.id) ?? 1;

  if (spreadA !== spreadB) return spreadB - spreadA;
  return spreadA > 1 ? a.name.localeCompare(b.name, "en") : 0;
}

/** Every unit, in the order of the game's collection screen. */
export const units = (unitsData as Unit[]).map((unit) => ({
  ...unit,
  techs: [...unit.techs].sort(compareTechs),
}));

/** Unit levels in ascending order, starting from level 1. */
export const levels = levelsData as Level[];

/** Every tag, in the order of the game's own tag filter. */
export const tags = tagsData as Tag[];

const unitsBySlug = new Map(units.map((unit) => [unit.slug, unit]));
const tagsById = new Map(tags.map((tag) => [tag.id, tag]));

// Unit slug -> the units it is strong against. Stored one way round only: the
// weak-against lists are read off the same pairs, so the two can never disagree.
const strongAgainstBySlug: Record<string, string[] | undefined> = matchupsData;

export function getUnit(slug: string): Unit | undefined {
  return unitsBySlug.get(slug);
}

/** The tags a unit always has, followed by the ones it only gains with a tech. */
export function getUnitTags(unit: Unit): UnitTag[] {
  const tags = unit.tags.flatMap(({ id, tech }) => {
    const tag = tagsById.get(id);
    return tag ? { ...tag, tech } : [];
  });

  return [...tags.filter((tag) => !tag.tech), ...tags.filter((tag) => tag.tech)];
}

/** Previous and next unit in roster order, wrapping around at both ends. */
export function getAdjacentUnits(unit: Unit): { previous: Unit; next: Unit } {
  const index = units.indexOf(unit);

  return {
    previous: units[(index - 1 + units.length) % units.length],
    next: units[(index + 1) % units.length],
  };
}

export function getMatchups(unit: Unit): { strongAgainst: Unit[]; weakAgainst: Unit[] } {
  const beaten = strongAgainstBySlug[unit.slug] ?? [];

  return {
    strongAgainst: beaten.flatMap((slug) => getUnit(slug) ?? []),
    weakAgainst: units.filter((other) =>
      strongAgainstBySlug[other.slug]?.includes(unit.slug),
    ),
  };
}
