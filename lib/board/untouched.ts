import type { Building } from "@/lib/board/types";
import {
  GONE,
  isAsStarted,
  STARTING,
  type Built,
  type Layout,
  type OpenLayout,
} from "./layout.ts";
import { squadsOn, standing, type Standing } from "./placement.ts";

/** A layout with the seat it is seen from, which says whose each squad is. */
export type Seated = Layout & Pick<OpenLayout, "at">;

/** What a board starts both players with today. */
const TODAY = STARTING.filter((id) => !GONE.includes(id));

/** Whether buildings are as a board starts them, today or before Update 2.2. */
function isUnchanged(built: Built): boolean {
  return (
    isAsStarted(built) || (!built.reversed && built.ids.join() === TODAY.join())
  );
}

/**
 * Whether the author left the enemy's side alone: no squad on it, nothing
 * bought for its army, and its buildings as the board starts them.
 */
export function isEnemyUntouched(layout: Seated): boolean {
  return (
    squadsOn(layout, "enemy").length === 0 &&
    Object.values(layout.armies.enemy.purchases).every((times) => times <= 0) &&
    isUnchanged(layout.built.enemy)
  );
}

/**
 * The buildings to draw on a strategy's board. An enemy's side that was left
 * alone is drawn empty, its buildings too: the strategy says nothing of the
 * enemy.
 */
export function standingWhereTouched(
  layout: Seated,
  buildings: Building[],
): Standing[] {
  const untouched = isEnemyUntouched(layout);

  return standing(layout.at, layout.built, buildings).filter(
    ({ side }) => side === "yours" || !untouched,
  );
}
