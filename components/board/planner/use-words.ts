import { useStrategyInAddress } from "@/components/board/planner/address";
import type { Opened } from "@/components/board/planner/strategy-bar";
import { useDraft } from "@/lib/strategies/draft";
import type { TitleAndDescription } from "@/lib/strategies/rules";

/**
 * The title and the description a board starts with: those of the author's own
 * strategy, as they are saved. Someone else's are theirs, so a copy has none.
 */
export function savedWords(
  opened: Opened | null | undefined,
): TitleAndDescription {
  return {
    title: opened?.saved ? opened.title : "",
    description: opened?.saved?.description ?? "",
  };
}

/**
 * The title and the description of the strategy the board is to be, for the
 * bar over the board and the panel beside it. It reads the address, so it is
 * only for what is rendered in the browser.
 */
export function useWords(opened: Opened | null | undefined) {
  const id = useStrategyInAddress();
  // Whose the strategy in the address is takes the server a moment to say.
  const strategy =
    !id || opened === null ? null : opened?.id === id ? opened : undefined;
  const saved = savedWords(strategy);
  const [words, keep] = useDraft(strategy?.id, saved);

  return {
    /** Nothing while the server is asked, and null for a new strategy. */
    strategy,
    words,
    /** Whether they were typed, and are not the saved ones. */
    isDraft: words !== saved,
    keep,
  };
}
