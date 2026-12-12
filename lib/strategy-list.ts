import type { Player, StrategyListing } from "./server/strategies.ts";
import type { RowParts } from "./strategy-parts.ts";

/**
 * A strategy as a list is handed it: a row's words, what the row draws of
 * the board, and where the board's small picture is. The board's code stays
 * behind: a row has no use for it.
 */
export type ListedStrategy = Omit<StrategyListing, "code"> &
  RowParts & { thumb: string };

/**
 * A stretch of a list, and the place the next one goes on from, if any. A
 * list of one player's strategies says who the player is.
 */
export type ListAnswer = {
  items: ListedStrategy[];
  next?: string;
  player?: Player;
};

/** The pictures and names a row draws, by the ids a listed strategy has. */
export type RowArt = {
  units: Record<string, { name: string; strip: string; chip: string }>;
  specialists: Record<string, { name: string; face: string }>;
  /** How large the small picture of a board is. */
  thumb: { width: number; height: number };
};
