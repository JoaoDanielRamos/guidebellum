import { catalog, type Board, type Seat } from "@/lib/board/boards";
import { unpackLayout } from "@/lib/board/code";
import { described, headline } from "@/lib/board/headline";
import {
  readLayout,
  sideOf,
  writeLayout,
  type Layout,
} from "@/lib/board/placement";
import { tables } from "@/lib/board/tables";

/**
 * Which look the picture of a shared board has. It is part of the picture's
 * address, and a picture may be kept for a year wherever it was fetched, so
 * the links already shared only get a new picture when this changes.
 */
export const LOOK = "3";

/** Where the picture of the board with this code is. */
export function pictureAddress(code: string): string {
  return `/board-picture/${LOOK}/${code}`;
}

/**
 * Which look the small picture of a board has, the one a strategy has in a
 * list. It is numbered apart from the picture of a shared link, so either
 * can change without the other being drawn again.
 */
export const THUMB_LOOK = "4";

/** How large the small picture is, whatever the board. */
export const THUMB = { width: 864, height: 744 };

/** Where the small picture of the board with this code is. */
export function thumbAddress(code: string): string {
  return `/board-thumb/${THUMB_LOOK}/${code}`;
}

/** A shared board as its link is previewed. */
export type Preview = {
  /** See `headline`. */
  title: string;
  /** See `described`. */
  words: string;
  layout: Layout & { on: Board; at: Seat };
};

/**
 * What to show for a link to the board with this code. Nothing for a code
 * that cannot be read, and nothing for a board with no squad on it: such a
 * link is previewed as the page itself.
 */
export function previewOf(code: string): Preview | undefined {
  const packed = unpackLayout(code, tables);
  if (!packed) return undefined;

  // Through its text, as the page reads it: a squad that cannot stand where
  // the code puts it is left out here too.
  const layout = readLayout(writeLayout(packed), catalog);
  const yours = layout.squads.filter(
    (squad) => sideOf(layout.at, squad) === "yours",
  ).length;
  const enemy = layout.squads.length - yours;
  if (yours + enemy === 0) return undefined;

  return {
    title: headline(layout.on.name),
    words: described(layout.on.name, yours, enemy),
    layout,
  };
}
