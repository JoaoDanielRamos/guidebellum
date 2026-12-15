import { boardAddress } from "./code.ts";

/**
 * What an address of the planner can ask for beside its board: to name the
 * strategy the board was opened from, to save the board, or to start on an
 * empty one. The planner reads them in `components/board/planner/address.tsx`,
 * and a pasted address is read in `lib/strategies/rules.ts`.
 */
export const ASKS = { strategy: "strategy", save: "save", fresh: "new" };

/** The planner with a strategy's board on it. */
export function strategyBoardLink(code: string, strategyId: string): string {
  return `${boardAddress(code)}?${ASKS.strategy}=${strategyId}`;
}

/**
 * The planner with this board on it, asking to be saved, and the strategy it
 * was opened from, if it was.
 */
export function saveBoardLink(code: string, strategyId?: string): string {
  const from = strategyId ? `&${ASKS.strategy}=${strategyId}` : "";

  return `${boardAddress(code)}?${ASKS.save}=1${from}`;
}

/** The planner with an empty board. */
export const NEW_BOARD_LINK = `/board?${ASKS.fresh}=1`;
