import type { UnitStats } from "@/lib/game/units";

export type Stat = {
  key: Exclude<keyof UnitStats, "unitCount">;
  label: string;
  /** The game's icon for the stat. */
  icon: string;
  /** The value, worded as in the game's unit panel. */
  format: (stats: UnitStats) => string;
  /** The number units are ordered by when sorting on the stat. */
  rank: (stats: UnitStats) => number;
};

const TARGET_LABELS: Record<UnitStats["target"], string> = {
  ground: "Ground Only",
  all: "Air & Ground",
};

/**
 * The rows of the game's unit panel, top to bottom. The stat panel, the sort
 * options and the value shown on a sorted card are all read from this list.
 */
export const STATS: Stat[] = [
  {
    key: "cost",
    label: "Cost",
    icon: "/ui/cost.png",
    format: (stats) => String(stats.cost),
    rank: (stats) => stats.cost,
  },
  {
    key: "hp",
    label: "HP",
    icon: "/ui/hp.png",
    format: (stats) => String(stats.hp),
    rank: (stats) => stats.hp,
  },
  {
    key: "speed",
    label: "Speed",
    icon: "/ui/speed.png",
    format: (stats) => `${stats.speed}m/s`,
    rank: (stats) => stats.speed,
  },
  {
    key: "attack",
    label: "ATK",
    icon: "/ui/atk.png",
    format: (stats) => String(stats.attack),
    rank: (stats) => stats.attack,
  },
  {
    key: "splashRange",
    label: "Splash range",
    icon: "/ui/splash-range.png",
    format: (stats) => `${stats.splashRange}m`,
    rank: (stats) => stats.splashRange,
  },
  {
    key: "attackInterval",
    label: "Attack interval",
    icon: "/ui/attack-interval.png",
    format: (stats) => `${stats.attackInterval}s`,
    rank: (stats) => stats.attackInterval,
  },
  {
    key: "range",
    label: "Range",
    icon: "/ui/range.png",
    format: (stats) => (stats.range === "melee" ? "Melee" : `${stats.range}m`),
    // Melee units sort below every ranged one.
    rank: (stats) => (stats.range === "melee" ? 0 : stats.range),
  },
  {
    key: "target",
    label: "Target",
    icon: "/ui/target.png",
    format: (stats) => TARGET_LABELS[stats.target],
    rank: (stats) => (stats.target === "all" ? 1 : 0),
  },
];
