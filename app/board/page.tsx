import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { BoardPlanner } from "@/components/board/planner/board-planner";
import { LARGEST_SQUARE } from "@/components/board/stage/stage-area";
import { boardData, WIDEST } from "@/lib/board/boards";
import { tables } from "@/lib/board/tables";
import { gameUpdate } from "@/lib/game/game-update";

/**
 * This one page is the board at every address: `/board`, and `/board/` with
 * a layout's code after it, which `next.config.ts` sends here and the
 * planner reads in the browser. So search engines are pointed at the bare
 * address from all of them, and the boards people share do not each become
 * a result.
 */
export const metadata: Metadata = {
  title: "Mechabellum Board Planner for 1v1 and 2v2",
  description:
    "Lay your squads and the enemy's out on the deployment grid of a Mechabellum 1v1 or 2v2 match, flanks included, and share the layout as a link.",
  alternates: { canonical: "/board" },
};

/**
 * What is left free at either side of the planner. On a small desktop the
 * board and the description need it more, so it is next to nothing there.
 */
const SIDE = "clamp(0.75rem, 10vw - 9rem, 3rem)";

/** How wide the description is beside the board: wider on a wider screen. */
const DESCRIPTION = "clamp(18rem, 10vw + 7.9rem, 22rem)";

/**
 * The room a board of the largest squares takes, in rem, with the gaps at its
 * sides and the lines around. The units and the description come on top.
 */
const ROOM = WIDEST * LARGEST_SQUARE + 3.25;

export default function BoardPage() {
  return (
    // The board is worth all the room a wide screen has, so this page runs
    // past the site's column, as far as a board of the largest squares needs.
    <div
      style={
        {
          "--side": SIDE,
          "--description": DESCRIPTION,
          "--room": `calc(${ROOM}rem + var(--units) + var(--description))`,
        } as CSSProperties
      }
      // The units have room for a fourth column on a screen 1920 wide, in a
      // window that does not quite fill it as well.
      className="[--units:15rem] min-[115rem]:[--units:18.5rem] lg:mx-[calc(50%_-_min(50vw_-_var(--side),var(--room)/2))]"
    >
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Board Planner</h1>

      <BoardPlanner
        data={boardData}
        tables={tables}
        gameUpdate={gameUpdate.name}
      />
    </div>
  );
}
