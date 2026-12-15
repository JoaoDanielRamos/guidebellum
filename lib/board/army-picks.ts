import towerUpgrades from "../../data/centers.json" with { type: "json" };

/** Each upgrade that is bought after another, with the one it is bought after. */
const NEEDS = new Map(
  (towerUpgrades as { id: string; after?: string }[]).flatMap(
    ({ id, after }) => (after ? [[id, after] as const] : []),
  ),
);

/** The upgrade that has to be bought before this one: the I that a II needs. */
export function firstOf(id: string): string | undefined {
  return NEEDS.get(id);
}

/**
 * What an army has bought, by the id of each upgrade, without what it could
 * not have: a II goes when its I is gone.
 */
export function withoutOrphans(
  upgrades: Record<string, number>,
): Record<string, number> {
  const stands = (id: string): boolean => {
    const first = firstOf(id);

    return first === undefined || ((upgrades[first] ?? 0) > 0 && stands(first));
  };

  return Object.fromEntries(
    Object.entries(upgrades).filter(([id]) => stands(id)),
  );
}
