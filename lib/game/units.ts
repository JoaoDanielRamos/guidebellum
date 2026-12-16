import levelsData from "@/data/levels.json";
import matchupsData from "@/data/matchups.json";
import tagsData from "@/data/tags.json";
import techMatchupsData from "@/data/tech-matchups.json";
import unitsData from "@/data/units.json";
import type { Effects } from "@/lib/game/effects";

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
  /** The tall artwork again, light enough for a page of list rows. */
  strip: string;
  /** The square portrait again at 72x72, as a list row draws it. */
  chip: string;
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
  /** The EXP a squad needs for each level after the first: level 2 comes first. */
  levelExp: number[];
  /** The EXP one unit of the squad gives when killed, at each level from the first. */
  killExp: number[];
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

// Unit slug -> techs of its own -> the units it is strong against once it has
// them, and not before. A key is one tech, or several joined by " + " that it
// needs together. Stored on the side of the unit with the techs.
const strongWithTechBySlug: Record<
  string,
  Record<string, string[]> | undefined
> = techMatchupsData;

export function getUnit(slug: string): Unit | undefined {
  return unitsBySlug.get(slug);
}

/** One of the game's tech names ends in a space, so names are compared without it. */
function getTech(unit: Unit, name: string): Tech | undefined {
  return unit.techs.find((tech) => tech.name.trim() === name);
}

/** The techs a key of `data/tech-matchups.json` names. */
function getTechs(unit: Unit, key: string): Tech[] {
  return key.split(" + ").map((name) => {
    const tech = getTech(unit, name);
    if (!tech) {
      throw new Error(
        `data/tech-matchups.json: ${unit.name} has no tech "${name}"`,
      );
    }
    return tech;
  });
}

// A slug or a tech name typed wrong would drop a matchup without a word, so
// the build stops on one.
for (const [slug, byTechs = {}] of Object.entries(strongWithTechBySlug)) {
  const unit = getUnit(slug);
  if (!unit) throw new Error(`data/tech-matchups.json names no unit: ${slug}`);

  for (const [name, beaten] of Object.entries(byTechs)) {
    if (getTechs(unit, name).length > unit.techSlots) {
      throw new Error(
        `data/tech-matchups.json: ${unit.name} cannot have "${name}" at once`,
      );
    }
    for (const slugBeaten of beaten) {
      const other = getUnit(slugBeaten);
      if (!other) {
        throw new Error(`data/tech-matchups.json names no unit: ${slugBeaten}`);
      }
      // A tech cannot be what wins a matchup the unit wins without it.
      if (strongAgainstBySlug[slug]?.includes(slugBeaten)) {
        throw new Error(
          `data/tech-matchups.json: ${unit.name} is strong against ${other.name} without "${name}"`,
        );
      }
    }
  }
}

/** The units a unit is strong against with techs of its own, for each set of techs that does it. */
function getStrongWithTech(unit: Unit): { techs: Tech[]; beaten: Unit[] }[] {
  return Object.entries(strongWithTechBySlug[unit.slug] ?? {}).map(
    ([key, slugs]) => ({
      techs: getTechs(unit, key),
      beaten: slugs.flatMap((slug) => getUnit(slug) ?? []),
    }),
  );
}

/** The tags a unit always has, followed by the ones it only gains with a tech. */
export function getUnitTags(unit: Unit): UnitTag[] {
  const tags = unit.tags.flatMap(({ id, tech }) => {
    const tag = tagsById.get(id);
    return tag ? { ...tag, tech } : [];
  });

  return [
    ...tags.filter((tag) => !tag.tech),
    ...tags.filter((tag) => tag.tech),
  ];
}

/** Previous and next unit in roster order, wrapping around at both ends. */
export function getAdjacentUnits(unit: Unit): { previous: Unit; next: Unit } {
  const index = units.indexOf(unit);

  return {
    previous: units[(index - 1 + units.length) % units.length],
    next: units[(index + 1) % units.length],
  };
}

/** A matchup that only holds once a unit has a tech. */
export type TechMatchup = {
  /** The other unit of the pair, as on the plain lists. */
  unit: Unit;
  /**
   * The ways it happens, any one of them on its own. A way is one tech, or
   * several that are needed together. The techs belong to whichever unit wins.
   */
  ways: Tech[][];
};

/** One entry for each unit, with every way named for it, in the game's unit order. */
function byUnit(pairs: { unit: Unit; techs: Tech[] }[]): TechMatchup[] {
  return units.flatMap((unit) => {
    const ways = pairs
      .filter((pair) => pair.unit === unit)
      .map((pair) => pair.techs);

    return ways.length > 0 ? { unit, ways } : [];
  });
}

export function getMatchups(unit: Unit): {
  strongAgainst: Unit[];
  weakAgainst: Unit[];
  /** Units this one only beats with a tech of its own. */
  strongWithTech: TechMatchup[];
  /** Units that only beat this one with a tech of theirs. */
  weakToTech: TechMatchup[];
} {
  const beaten = strongAgainstBySlug[unit.slug] ?? [];

  return {
    strongAgainst: beaten.flatMap((slug) => getUnit(slug) ?? []),
    weakAgainst: units.filter((other) =>
      strongAgainstBySlug[other.slug]?.includes(unit.slug),
    ),
    strongWithTech: byUnit(
      getStrongWithTech(unit).flatMap(({ techs, beaten }) =>
        beaten.map((other) => ({ unit: other, techs })),
      ),
    ),
    weakToTech: byUnit(
      units.flatMap((other) =>
        getStrongWithTech(other).flatMap(({ techs, beaten }) =>
          beaten.includes(unit) ? { unit: other, techs } : [],
        ),
      ),
    ),
  };
}
