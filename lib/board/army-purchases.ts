import type { ArmyPurchase } from "@/lib/board/types";
import type { TowerUpgrade } from "@/lib/game/tower-upgrades";
import { canStand } from "../game/centers.ts";

/**
 * What an army has bought, by the id of each purchase, without what it could
 * not have: a II goes when its I is gone.
 */
export function withoutOrphans(
  purchases: Record<string, number>,
): Record<string, number> {
  const isBought = (id: string) => (purchases[id] ?? 0) > 0;

  return Object.fromEntries(
    Object.entries(purchases).filter(([id]) => canStand(id, isBought)),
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
const MOST_TIMES = 9;

/** The metres an army's purchases add to the range of every unit they reach. */
export function metresOf(
  purchases: ArmyPurchase[],
  taken: Record<string, number>,
): number {
  return purchases.reduce(
    (total, { id, effects }) =>
      total +
      (typeof effects?.range === "number" ? effects.range : 0) *
        (taken[id] ?? 0),
    0,
  );
}

/**
 * What an army has bought, in the order the game lists it. A board's link keeps
 * the order it is given, so without this one army would have several links.
 */
export function inListOrder(
  purchases: Pick<ArmyPurchase, "id">[],
  bought: Record<string, number>,
): Record<string, number> {
  return Object.fromEntries(
    purchases.flatMap(({ id }) => (bought[id] > 0 ? [[id, bought[id]]] : [])),
  );
}

/** How many times an army purchase can be taken. */
export function timesOf(purchase: ArmyPurchase): number {
  return "repeatable" in purchase && purchase.repeatable ? MOST_TIMES : 1;
}
