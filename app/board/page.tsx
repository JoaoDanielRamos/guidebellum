import type { Metadata } from "next";
import { BoardPlanner } from "@/components/board-planner";
import {
  armyUpgrades,
  boards,
  boardUnits,
  buildings,
  SQUARE,
} from "@/lib/boards";
import { levels } from "@/lib/units";

export const metadata: Metadata = {
  title: "Mechabellum Board Planner for 1v1 and 2v2",
  description:
    "Lay your squads and the enemy's out on the deployment grid of a Mechabellum 1v1 or 2v2 match, flanks included, and share the layout as a link.",
};

export default function BoardPage() {
  return (
    // The board is worth all the room a wide screen has, so this page runs
    // past the site's column, as far as a board of the largest squares needs.
    <div className="xl:mx-[calc(50%_-_min(50vw_-_1.5rem,48.875rem))]">
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Board Planner</h1>

      <p className="max-w-prose text-xl text-text">
        Your field and the enemy&apos;s, square for square, with the flanks.
        Set squads down on your side to practice spacing and work out a
        layout, and on the enemy&apos;s side to plan against theirs. Pick a
        squad to give it a level, tech and an item, and its ring shows how
        far it then reaches.
      </p>
      <BoardPlanner
        boards={boards}
        units={boardUnits}
        upgrades={armyUpgrades}
        buildings={buildings}
        levels={levels}
        metres={SQUARE}
      />
    </div>
  );
}
