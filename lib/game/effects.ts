/**
 * What a tech, an item, a reinforcement, a specialist or a center upgrade
 * changes on a unit, as the game stores it. Anything it does that is not a
 * number on the unit panel or a price is only in its description.
 */
export type Effects = {
  /** Fractions of the stat: 0.3 is +30%. A list holds one value per level. */
  hp?: number | number[];
  attack?: number | number[];
  /** As `attack`, against aircraft or against ground units only. */
  attackVsAir?: number;
  attackVsGround?: number;
  /** Metres. A list holds one value per level. */
  range?: number | number[];
  /** Metres, against aircraft or against ground units only. */
  rangeVsAir?: number;
  rangeVsGround?: number;
  /** Metres. */
  splashRange?: number;
  /** Metres per second. */
  speed?: number;
  /** Seconds. */
  attackInterval?: number;
  /** A fraction of the attack interval. */
  attackIntervalRate?: number;
  /** What the unit can attack once this is on it. */
  target?: "ground" | "all";
  /** Supply added to the price of the unit, of each level and of each tech. */
  recruitCost?: number;
  levelCost?: number;
  techCost?: number;
  /** Items the unit can carry beyond its first. */
  itemSlots?: number;
};
