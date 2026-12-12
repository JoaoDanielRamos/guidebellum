import type { StrategyListing } from "./server/strategies.ts";
import type { RowParts } from "./strategy-parts.ts";

/**
 * A strategy as a list is handed it: a row's words, what the row draws of
 * the board, and where the board's small picture is. The board's code stays
 * behind: a row has no use for it.
 */
export type ListedStrategy = Omit<StrategyListing, "code"> &
  RowParts & { thumb: string };

/** A stretch of a list, and the place the next one goes on from, if any. */
export type ListAnswer = { items: ListedStrategy[]; next?: string };
