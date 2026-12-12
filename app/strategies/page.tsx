import type { Metadata } from "next";
import { Suspense } from "react";
import { StrategyList, StrategyListWaiting } from "@/components/strategy-list";
import type { RowArt } from "@/components/strategy-row";
import { THUMB } from "@/lib/board-preview";
import { boards } from "@/lib/boards";
import { specialists } from "@/lib/openings";
import { patch } from "@/lib/patch";
import { units } from "@/lib/units";

export const metadata: Metadata = {
  title: "Mechabellum Strategies",
  description:
    "Mechabellum board layouts that players have saved and shared, with their plans, voted up and down by everyone.",
  alternates: { canonical: "/strategies" },
};

/** The names and pictures the rows draw. The rest of the game's data stays here. */
const art: RowArt = {
  units: Object.fromEntries(
    units.map(({ slug, name, strip, chip }) => [slug, { name, strip, chip }]),
  ),
  specialists: Object.fromEntries(
    specialists.map(({ id, name, face }) => [id, { name, face }]),
  ),
  thumb: THUMB,
};

const boardNames = boards.map(({ id, name }) => ({ id, name }));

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
          <StrategyListWaiting current={patch.name} boards={boardNames} />
        }
      >
        <StrategyList current={patch.name} boards={boardNames} art={art} />
      </Suspense>
    </>
  );
}
