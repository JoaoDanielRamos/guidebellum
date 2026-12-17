import { useMemo, useState } from "react";
import { packLayout, type CodeTables } from "@/lib/board/code";
import {
  EMPTY_YOUR_PLAN,
  NO_ARMIES,
  withoutGone,
  type Layout,
  type OpenLayout,
} from "@/lib/board/layout";
import { readLayout, writeLayout, type Catalog } from "@/lib/board/layout-text";
import { standing } from "@/lib/board/placement";
import { saveLayoutText, useLayoutText } from "@/lib/board/saved-layout";
import { putBack, takeAway } from "@/lib/strategies/draft";
import type { TitleAndDescription } from "@/lib/strategies/rules";

/** How many changes can be taken back. */
const UNDO_STEPS = 50;

/** A layout to go back to, with the words a new strategy took from it. */
type Earlier = { text: string; words?: TitleAndDescription };

/**
 * What Clear Board takes off: what the two armies have bought goes with the
 * squads, and so does Your Plan. The buildings are the board's, and stay.
 */
const CLEARED: Partial<Layout> = {
  squads: [],
  armies: NO_ARMIES,
  yourPlan: EMPTY_YOUR_PLAN,
};

function open(text: string, catalog: Catalog): OpenLayout {
  return withoutGone(readLayout(text, catalog));
}

/**
 * The layout on the board, and every way it changes. It is one piece of text,
 * kept in the page address as a short code, so nothing here is its own to
 * save. The earlier layouts are text as well.
 *
 * Everything laid out here is for the game as it is today: a board from before
 * an update opens without the buildings that update took out.
 */
export function useBoardLayout(catalog: Catalog, tables: CodeTables) {
  const text = useLayoutText(tables);
  const layout = useMemo(() => open(text, catalog), [text, catalog]);
  const [past, setPast] = useState<Earlier[]>([]);

  const current = writeLayout(layout);
  // The board a first visit opens on. Its address is the page's own, bare.
  const untouched = useMemo(() => writeLayout(open("", catalog)), [catalog]);

  /** The code a layout has in the address. */
  function codeOf(layoutText: string, written: Layout): string {
    return layoutText === untouched ? "" : packLayout(written, tables);
  }

  /** Keeps another layout, with the one on the board to go back to. */
  function replace(
    nextText: string,
    code: string,
    words?: TitleAndDescription,
  ) {
    if (nextText === current) return;

    setPast([...past, { text: current, words }].slice(-UNDO_STEPS));
    saveLayoutText(nextText, code);
  }

  function commit(change: Partial<Layout>) {
    const next = { ...layout, ...change };
    const nextText = writeLayout(next);
    replace(nextText, codeOf(nextText, next));
  }

  /** Takes the last change back. It answers with the layout there is again. */
  function undo(): OpenLayout | undefined {
    const previous = past.at(-1);
    if (previous === undefined) return undefined;

    const earlier = open(previous.text, catalog);
    setPast(past.slice(0, -1));
    saveLayoutText(previous.text, codeOf(previous.text, earlier));
    if (previous.words) putBack(previous.words);
    return earlier;
  }

  // The buildings that stand, and the squares no squad can take for them.
  const stood = standing(layout.at, layout.built, catalog.buildings);

  return {
    /** As it was read, which is not yet as it is written. See `current`. */
    text,
    layout,
    /** What the layout on the board is written as. */
    current,
    code: codeOf(current, layout),
    stood,
    blocked: stood.map(({ area }) => area),
    commit,
    canUndo: past.length > 0,
    undo,
    /** Whether no squad stands on it. There may be purchases and picks. */
    isEmpty: layout.squads.length === 0,
    isClear: current === writeLayout({ ...layout, ...CLEARED }),
    clear: () => commit(CLEARED),
    /**
     * Leaves the board as a first visit finds it, for a new strategy to start
     * on, and takes the words written for it. Undo brings both back. A board
     * that is bare already has nothing to undo, so its words stay.
     */
    startFresh() {
      if (current !== untouched) replace(untouched, "", takeAway());
    },
  };
}

export type BoardLayout = ReturnType<typeof useBoardLayout>;
