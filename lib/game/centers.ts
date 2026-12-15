// The path here is written out in full, with no `@/`, so the tests can load
// this file with nothing but Node.
import towerUpgrades from "../../data/centers.json" with { type: "json" };

/** The two places a commander buys tower upgrades at. */
export type Center = "research" | "command";

/** What the game calls each of them. */
export const CENTER_NAMES: Record<Center, string> = {
  research: "Research Center",
  command: "Command Center",
};

/**
 * Each tower upgrade that is bought after another, with the one it is bought
 * after.
 */
const NEEDS = new Map(
  (towerUpgrades as { id: string; after?: string }[]).flatMap(
    ({ id, after }) => (after ? [[id, after] as const] : []),
  ),
);

/**
 * The tower upgrade that has to be bought before this one: the I that a II
 * needs.
 */
export function firstOf(id: string): string | undefined {
  return NEEDS.get(id);
}

/**
 * Whether a tower upgrade can be had by someone who has bought others: a II
 * only with its I. Anything else that is bought needs nothing first.
 */
export function canStand(
  id: string,
  isBought: (id: string) => boolean,
): boolean {
  const first = firstOf(id);

  return first === undefined || (isBought(first) && canStand(first, isBought));
}
