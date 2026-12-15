import type { ReactElement } from "react";
import { boardOf, PictureBoard } from "@/components/board/picture/board";
import { buildings } from "@/lib/board/boards";
import type { OpenLayout } from "@/lib/board/layout";
import { THUMB } from "@/lib/board/picture-size";
import { standingWhereTouched } from "@/lib/board/untouched";
import { VOID } from "@/lib/site/site";

/**
 * How many squares across the small picture is: as many as the widest board.
 */
const ACROSS = 72;

/**
 * The small picture of a board, which a strategy has in a list. The list
 * tilts it and looks at every board from the same place, so each picture is
 * the same number of squares across and fills its size to the edge. A
 * narrower board has its teammate's side beside it, dimmed, on the side the
 * teammate is on.
 *
 * The ground is the one the board's own page has, with a line a square and
 * the game's marks.
 *
 * An enemy side the author left as the board starts it is drawn empty,
 * without its wall and its cannon: the strategy says nothing of the enemy.
 */
export async function thumbnail(layout: OpenLayout): Promise<ReactElement> {
  const seat = layout.at;
  const board = await boardOf(layout, standingWhereTouched(layout, buildings));
  const columns = Math.max(ACROSS, seat.columns);
  const cell = Math.min(
    Math.floor(THUMB.width / columns),
    Math.floor(THUMB.height / seat.rows),
  );
  const small = {
    columns,
    shift: seat.ally?.side === "left" ? columns - seat.columns : 0,
    // The list shows a square six pixels wide, and its lines one.
    line: Math.max(1, Math.floor(cell / 6)),
  };

  return (
    <div
      style={{
        display: "flex",
        width: THUMB.width,
        height: THUMB.height,
        backgroundColor: VOID,
      }}
    >
      <PictureBoard
        {...board}
        cell={cell}
        fine={false}
        levels={false}
        small={small}
      />
    </div>
  );
}
