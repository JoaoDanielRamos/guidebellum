/** A squad's EXP at a level. */
export type ExpAtLevel = {
  /** The EXP the squad needs to reach the next level. Nothing at the highest. */
  toNext: number | undefined;
  /** The EXP the whole squad gives when it is killed. */
  whenKilled: number;
  /** The EXP one of its units gives, where the squad has more than one. */
  each: number | undefined;
};

/** What the EXP of a squad is read from. */
type Leveled = {
  /** The EXP the squad needs for each level after the first: level 2 comes first. */
  levelExp: number[];
  /** The EXP one of its units gives when killed, at each level from the first. */
  killExp: number[];
  unitCount: number;
};

/**
 * A squad's EXP at a level: what it needs for the next one, and what killing
 * it gives. The game's files have the second for one unit, so a squad's is
 * that many times over.
 */
export function expAt(
  { levelExp, killExp, unitCount }: Leveled,
  level: number,
): ExpAtLevel {
  const each = killExp[level - 1];

  return {
    // The list starts at level 2, so a level's own place in it is the step up.
    toNext: levelExp[level - 1],
    whenKilled: each * unitCount,
    each: unitCount > 1 ? each : undefined,
  };
}
