import { CENTER_NAMES, type Center } from "@/lib/game/centers";
import type { Effects } from "@/lib/game/effects";
import type { Item } from "@/lib/game/items";
import type { Specialist } from "@/lib/game/openings";
import type { Reinforcement } from "@/lib/game/reinforcements";
import type { TowerUpgrade } from "@/lib/game/tower-upgrades";
import type { Level, Tech, Unit, UnitStats } from "@/lib/game/units";

/** What has been put on a unit in the lab. */
export type Loadout = {
  /** Counted from 1. */
  level: number;
  /** In the order they were bought, which is what sets the price of each. */
  techs: Tech[];
  items: Item[];
  /** A reinforcement taken twice is in the list twice. */
  reinforcements: Reinforcement[];
  towerUpgrades: TowerUpgrade[];
  /** The one specialist the match was opened with. It costs no supply. */
  specialist?: Specialist;
};

export type CostLine = {
  label: string;
  /** How the amount comes about, where it is not one price. */
  detail?: string;
  amount: number;
};

/** A stat as it is against one kind of target only. */
export type Versus = {
  stat: "attack" | "range";
  against: "air" | "ground";
  value: number;
};

export type Build = {
  /** The rows of the unit panel with the loadout applied. `cost` is the price of the unit alone. */
  stats: UnitStats;
  /** ATK and range against aircraft or ground units, where the loadout sets them apart. */
  versus: Versus[];
  cost: {
    lines: CostLine[];
    total: number;
    /** Mounted items the game does not sell as a card, which add nothing to the total. */
    unpriced: Item[];
  };
};

type Amount = Exclude<keyof Effects, "target">;

const AGAINST = [
  { against: "air", attack: "attackVsAir", range: "rangeVsAir" },
  { against: "ground", attack: "attackVsGround", range: "rangeVsGround" },
] as const;

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

/** Sums of decimals can leave a tail, as 0.1 + 0.2 does. */
const tidy = (value: number) => Math.round(value * 100) / 100;

/**
 * HP and ATK as the unit panel writes them. The game drops the decimals
 * where it could round: an ATK of 3859 with 35% more reads 5209, and the
 * product is 5209.65. The sliver added first is for a product that is whole
 * on paper and comes out a hair under in floating point.
 */
const whole = (value: number) => Math.floor(value + 1e-6);

/**
 * What every tech already on a unit adds to the price of its next one. The
 * game's files hold no figure for a standard match, only a setting that would
 * replace it and is unset. 200 is what the game charges.
 */
export const TECH_PRICE_STEP = 200;

function effectsOf(loadout: Loadout): Effects[] {
  const { techs, items, reinforcements, towerUpgrades, specialist } = loadout;

  return [
    ...techs,
    ...items,
    ...reinforcements,
    ...towerUpgrades,
    specialist,
  ].flatMap((source) => source?.effects ?? []);
}

/** Every value the loadout has for one kind of change, at the unit's level. */
function collect(effects: Effects[], key: Amount, level: number): number[] {
  return effects.flatMap((effect) => {
    const value = effect[key];
    if (value === undefined) return [];

    return Array.isArray(value) ? value[level - 1] : value;
  });
}

/**
 * How the percentages on one stat combine. Bonuses are added together and
 * penalties are multiplied in, so no pile of penalties takes a stat to zero.
 * The game's files do not spell the rule out. This is the one its official
 * wiki gives.
 */
function combine(rates: number[]): number {
  let bonus = 1;
  let penalty = 1;

  for (const rate of rates) {
    if (rate > 0) bonus += rate;
    else penalty *= 1 + rate;
  }

  return bonus * penalty;
}

/**
 * Damage per second, from the two rows of the panel that give it: the ATK of
 * one hit over the attack interval, for one unit or for a squad of them. The
 * panel's ATK is that of a single hit, so a unit that fires several in one
 * attack, or whose beam grows the longer it holds, deals more than this.
 */
export function getDps(
  { attack, attackInterval }: Pick<UnitStats, "attack" | "attackInterval">,
  units = 1,
): number {
  return attackInterval > 0 ? Math.round((attack / attackInterval) * units) : 0;
}

/** How many items the unit can carry with these reinforcements. */
export function getItemSlots(
  unit: Unit,
  reinforcements: Reinforcement[],
): number {
  if (!unit.canEquipItems) return 0;

  return (
    1 +
    sum(
      reinforcements.map(
        (reinforcement) => reinforcement.effects?.itemSlots ?? 0,
      ),
    )
  );
}

/**
 * What a tech costs: its listed price, the step for every tech bought before
 * it, and what the loadout's reinforcements take off. A tech that is not on the
 * unit is priced as the next one to buy.
 */
export function getTechPrice(tech: Tech, loadout: Loadout): number {
  const change = sum(collect(effectsOf(loadout), "techCost", loadout.level));
  const place = loadout.techs.indexOf(tech);
  const before = place === -1 ? loadout.techs.length : place;

  return Math.max(0, tech.cost + before * TECH_PRICE_STEP + change);
}

/** The unit's panel and its price with a loadout on it. */
export function applyLoadout(
  unit: Pick<Unit, "stats" | "levelCost">,
  loadout: Loadout,
  levels: Level[],
): Build {
  const { level, techs, items, reinforcements, towerUpgrades } = loadout;
  const effects = effectsOf(loadout);
  const all = (key: Amount) => collect(effects, key, level);
  const base = unit.stats;
  const scale = levels[level - 1];

  const attackWith = (extra: number[]) =>
    whole(base.attack * scale.attack * combine([...all("attack"), ...extra]));

  // Nothing in the game turns a melee unit into a ranged one.
  const range =
    base.range === "melee"
      ? base.range
      : Math.max(0, tidy(base.range + sum(all("range"))));

  const versus = AGAINST.flatMap((keys): Versus[] => {
    const { against } = keys;
    const attack = all(keys.attack);
    const reach = all(keys.range);

    return [
      ...(attack.length > 0
        ? [{ stat: "attack" as const, against, value: attackWith(attack) }]
        : []),
      ...(reach.length > 0 && range !== "melee"
        ? [{ stat: "range" as const, against, value: tidy(range + sum(reach)) }]
        : []),
    ];
  });

  const stats: UnitStats = {
    ...base,
    cost: Math.max(0, base.cost + sum(all("recruitCost"))),
    hp: whole(base.hp * scale.hp * combine(all("hp"))),
    attack: attackWith([]),
    speed: Math.max(0, tidy(base.speed + sum(all("speed")))),
    splashRange: Math.max(0, tidy(base.splashRange + sum(all("splashRange")))),
    // Seconds are added before the percentages apply. The files do not say
    // which comes first.
    attackInterval: Math.max(
      0,
      tidy(
        (base.attackInterval + sum(all("attackInterval"))) *
          combine(all("attackIntervalRate")),
      ),
    ),
    range,
    target: effects.reduce(
      (target, effect) => effect.target ?? target,
      base.target,
    ),
  };

  const levelPrice = Math.max(0, unit.levelCost + sum(all("levelCost")));
  const bought = level - 1;
  const techPrice = sum(techs.map((tech) => getTechPrice(tech, loadout)));
  const techListed = sum(
    techs.map((tech) => getTechPrice(tech, { ...loadout, techs: [] })),
  );
  const priceOf = (center: Center) =>
    sum(
      towerUpgrades
        .filter((upgrade) => upgrade.center === center)
        .map((upgrade) => upgrade.cost),
    );

  // The unit, then whatever was bought for it.
  const lines: CostLine[] = [
    { label: "Unit", amount: stats.cost },
    ...[
      {
        label: "Levels",
        detail: `${bought} at ${levelPrice}`,
        amount: bought * levelPrice,
      },
      {
        label: "Tech",
        detail:
          techPrice > techListed
            ? `${techPrice - techListed} from the rising price`
            : undefined,
        amount: techPrice,
      },
      {
        label: "Reinforcements",
        amount: sum(reinforcements.map((reinforcement) => reinforcement.cost)),
      },
      { label: "Items", amount: sum(items.map((item) => item.cost ?? 0)) },
      { label: CENTER_NAMES.research, amount: priceOf("research") },
      {
        label: CENTER_NAMES.command,
        detail: "one round",
        amount: priceOf("command"),
      },
    ].filter((line) => line.amount > 0),
  ];

  return {
    stats,
    versus,
    cost: {
      lines,
      total: sum(lines.map((line) => line.amount)),
      unpriced: items.filter((item) => item.cost === undefined),
    },
  };
}

/** The list with the id taken out if it is in it, and added if it is not. */
export function toggled(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
}
