import type { Metadata } from "next";
import { Suspense } from "react";
import {
  StrategyList,
  StrategyListWaiting,
} from "@/components/strategies/strategy-list";
import { boardNames } from "@/lib/board/boards";
import { gameUpdate } from "@/lib/game/game-update";
import { rowArt } from "@/lib/strategies/row-art";

export const metadata: Metadata = {
  title: "Mechabellum Strategies",
  description:
    "Mechabellum board layouts that players have saved and shared, with their plans, voted up and down by everyone.",
  alternates: { canonical: "/strategies" },
};

// The page is the same for everyone and is built once. The list reads what
// to show from the address in the browser, and asks for its rows there.
export default function StrategiesPage() {
  return (
    <>
      <h1 className="sr-only">Strategies</h1>
      <p className="max-w-prose text-xl">
        Board layouts players have saved and shared, voted up and down by
        everyone. Open one to read the plan, or take it into the Board Planner
        and make it your own.
      </p>
      <Suspense
        fallback={
          <StrategyListWaiting current={gameUpdate.name} boards={boardNames} />
        }
      >
        <StrategyList
          current={gameUpdate.name}
          boards={boardNames}
          art={rowArt}
        />
      </Suspense>
    </>
  );
}
