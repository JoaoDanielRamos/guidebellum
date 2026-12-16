import type { Metadata } from "next";
import { BoardPlanner } from "@/components/board/board-planner";
import {
  armyPurchases,
  boards,
  boardUnits,
  buildings,
  yourPlanReinforcements,
  yourPlanLineups,
  yourPlanSpecialists,
  SQUARE,
} from "@/lib/board/boards";
import { tables } from "@/lib/board/tables";
import { gameUpdate } from "@/lib/game/game-update";
import { levels } from "@/lib/game/units";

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

export default function BoardPage() {
  return (
    // The board is worth all the room a wide screen has, so this page runs
    // past the site's column, as far as a board of the largest squares needs.
    <div className="xl:mx-[calc(50%_-_min(50vw_-_1.5rem,48.875rem))]">
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Board Planner</h1>

      <p className="max-w-prose text-xl text-text">
        Your field and the enemy&apos;s, square for square, with the flanks. Set
        squads down on your side to practice spacing and work out a layout, and
        on the enemy&apos;s side to plan against theirs. Pick a squad to give it
        a level, tech and an item, and its ring shows how far it then reaches.
      </p>
      <BoardPlanner
        boards={boards}
        units={boardUnits}
        purchases={armyPurchases}
        buildings={buildings}
        levels={levels}
        specialists={yourPlanSpecialists}
        lineups={yourPlanLineups}
        yourPlanReinforcements={yourPlanReinforcements}
        metres={SQUARE}
        tables={tables}
        gameUpdate={gameUpdate.name}
      />
    </div>
  );
}
