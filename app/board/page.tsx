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
 * The room the list and the description on either side of the board take, their
 * gaps and the lines around, in rem.
 */
const BESIDE = 34.75;

/** How wide the planner is with a board of the largest squares, in rem. */
const ROOM = WIDEST * LARGEST_SQUARE + BESIDE;

export default function BoardPage() {
  return (
    // The board is worth all the room a wide screen has, so this page runs
    // past the site's column, as far as a board of the largest squares needs.
    <div
      style={{ "--half": `${ROOM / 2}rem` } as CSSProperties}
      className="xl:mx-[calc(50%_-_min(50vw_-_1.5rem,var(--half)))]"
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
