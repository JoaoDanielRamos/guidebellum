import type { ArmyUpgrade, BoardUnit } from "@/lib/board/boards";
import type { Army, Squad } from "@/lib/board/placement";
import type { Effects } from "@/lib/game/effects";
import { applyLoadout, type Build } from "@/lib/game/loadout";
import type { Level } from "@/lib/game/units";

/** How far a unit reaches, in metres. */
export type Reach = {
  ground: number;
  /** Left out for a unit that cannot attack aircraft. */
  air?: number;
};

/**
 * A ring to draw for a reach. There is one where the unit reaches as far in
 * the air as on the ground, or attacks ground units only, and two where the
 * distances differ.
 */
export type Ring = { against: "all" | "ground" | "air"; metres: number };

/** What a ring is for, where it is not for everything. */
export const AGAINST: Record<Ring["against"], string> = {
  all: "",
  ground: "Ground",
  air: "Air",
};

const CHANGES = ["range", "rangeVsAir", "rangeVsGround", "target"] as const;

/** Whether something changes how far a unit reaches, or what it can reach. */
export function changesReach(effects?: Effects): boolean {
  return CHANGES.some((key) => effects?.[key] !== undefined);
}

/** What a build reaches. A melee unit reaches nothing from where it stands. */
export function reachOf({ stats, versus }: Build): Reach | undefined {
  const { range, target } = stats;
  if (range === "melee") return undefined;

  const against = (kind: "air" | "ground") =>
    versus.find((entry) => entry.stat === "range" && entry.against === kind)
      ?.value ?? range;

  return {
    ground: against("ground"),
    air: target === "all" ? against("air") : undefined,
  };
}

export function ringsOf({ ground, air }: Reach): Ring[] {
  if (air === undefined) return [{ against: "ground", metres: ground }];
  if (air === ground) return [{ against: "all", metres: ground }];

  return [
    { against: "ground", metres: ground },
    { against: "air", metres: air },
  ];
}

/**
 * How far a squad reaches with what its army has bought: the squad's own
 * level and item, the tech and the cards of its unit, and the upgrades of the
 * whole army that reach the unit. The arithmetic is the lab's.
 */
export function squadReach(
  unit: BoardUnit,
  squad: Pick<Squad, "level" | "item">,
  army: Army,
  upgrades: ArmyUpgrade[],
  levels: Level[],
): Reach | undefined {
  const kit = army.kits[unit.slug];
  // One taken twice is in the list twice.
  const bought = upgrades.flatMap((upgrade) =>
    unit.army.includes(upgrade.id)
      ? Array<ArmyUpgrade>(army.upgrades[upgrade.id] ?? 0).fill(upgrade)
      : [],
  );

  return reachOf(
    applyLoadout(
      unit,
      {
        level: squad.level ?? 1,
        techs: unit.techs.filter(({ id }) => kit?.techs.includes(id)),
        items: unit.items.filter(({ id }) => id === squad.item),
        cards: [
          ...unit.cards.filter(({ id }) => kit?.cards.includes(id)),
          ...bought.flatMap((upgrade) => ("center" in upgrade ? [] : upgrade)),
        ],
        towerUpgrades: bought.flatMap((upgrade) =>
          "center" in upgrade ? upgrade : [],
        ),
      },
      levels,
    ),
  );
}
