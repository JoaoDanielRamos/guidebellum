import type { Metadata } from "next";
import { BoardPlanner } from "@/components/board-planner";
import { logPostHog } from "@/instrumentation";
import { boards, boardUnits, SQUARE } from "@/lib/boards";

export const metadata: Metadata = {
  title: "Mechabellum Board Planner for 1v1 and 2v2",
  description:
    "Lay your squads and the enemy's out on the deployment grid of a Mechabellum 1v1 or 2v2 match, flanks included, and share the layout as a link.",
};

export default function BoardPage() {
  logPostHog("board_planner_rendered", { board_count: boards.length });

  return (
    <>
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Board Planner</h1>

      <p className="max-w-prose text-xl text-text">
        Your field and the enemy&apos;s, square for square, with the flanks.
        Set squads down on your side to practice spacing and work out a
        layout, and on the enemy&apos;s side to plan against theirs.
      </p>
      <BoardPlanner boards={boards} units={boardUnits} metres={SQUARE} />
    </>
  );
}
