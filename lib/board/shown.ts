/**
 * Which layout the board page shows, and what its address then needs. The
 * rules `lib/board/saved-layout.ts` goes by, apart from the browser it reads.
 */

/** Where a layout can come from. */
export type Sources = {
  /** The layout whose code the address has. Nothing if it has none that can be read. */
  linked: string | undefined;
  /** The text after a `#` in the address, as links had it before there were codes. */
  hash: string;
  /** The layout the browser has kept. Nothing where it has kept none. */
  kept: string | null;
  /** The layout that was last on screen. */
  last: string | undefined;
};

/**
 * A layout in the address wins, so a link opens the board it was copied from.
 * A link from before layouts were codes has the text itself, after a `#`.
 *
 * The bare address, where the header's tab leads, is the board the browser
 * has kept. So from a board opened from a link the tab leads back to one's
 * own. Where none is kept the board that was open stays, or a first visit
 * that came by a link would lose it to an empty one.
 */
export function shownOf({ linked, hash, kept, last }: Sources): string {
  if (linked !== undefined) return linked;

  return (hash || kept) ?? last ?? "";
}

/**
 * What the address needs once a layout is drawn: nothing, the layout's code
 * written into it, or the page drawn again first.
 *
 * The last is for an address that changed under the page, as when the
 * header's tab is picked, and now calls for another layout than the one
 * drawn. That one is drawn, and its code follows when this is asked again.
 */
export function stepFor(at: {
  /** The layout the address calls for, and the one on screen. */
  shown: string;
  drawn: string;
  pathname: string;
  hash: string;
  /** The address the layout on screen has by its code. */
  address: string;
}): "leave" | "write" | "redraw" {
  if (at.shown !== at.drawn) return "redraw";

  return at.pathname === at.address && !at.hash ? "leave" : "write";
}
