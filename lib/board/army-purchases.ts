import type { ArmyPurchase } from "@/lib/board/types";
import type { TowerUpgrade } from "@/lib/game/tower-upgrades";
import towerUpgrades from "../../data/centers.json" with { type: "json" };

/** Each tower upgrade that is bought after another, with the one it is bought after. */
const NEEDS = new Map(
  (towerUpgrades as { id: string; after?: string }[]).flatMap(
    ({ id, after }) => (after ? [[id, after] as const] : []),
  ),
);

/** The tower upgrade that has to be bought before this one: the I that a II needs. */
export function firstOf(id: string): string | undefined {
  return NEEDS.get(id);
}

/**
 * What an army has bought, by the id of each purchase, without what it could
 * not have: a II goes when its I is gone.
 */
export function withoutOrphans(
  purchases: Record<string, number>,
): Record<string, number> {
  const stands = (id: string): boolean => {
    const first = firstOf(id);

    return (
      first === undefined || ((purchases[first] ?? 0) > 0 && stands(first))
    );
  };

  return Object.fromEntries(
    Object.entries(purchases).filter(([id]) => stands(id)),
  );
}

/** Whether an army purchase is a tower upgrade, and not a reinforcement. */
export function isTowerUpgrade(
  purchase: ArmyPurchase,
): purchase is TowerUpgrade {
  return "center" in purchase;
}

/**
 * The most times one army purchase can be taken on the board. The game sets no
 * limit to a card it offers again. This one keeps the count to one digit.
 */
export const MOST_TIMES = 9;

/** How many times an army purchase can be taken. */
export function timesOf(purchase: ArmyPurchase): number {
  return "repeatable" in purchase && purchase.repeatable ? MOST_TIMES : 1;
}
