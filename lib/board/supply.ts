import type { Squad } from "./layout.ts";
import type { BoardUnit } from "./types.ts";

/** What squads cost together. A level and an item are not counted. */
export function supplyOf(
  squads: Squad[],
  units: Map<string, BoardUnit>,
): number {
  return squads.reduce(
    (sum, squad) => sum + (units.get(squad.unit)?.stats.cost ?? 0),
    0,
  );
}
