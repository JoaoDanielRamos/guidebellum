import type { Metadata } from "next";
import { Suspense } from "react";
import {
  PlayerStrategies,
  PlayerStrategiesWaiting,
} from "@/components/strategies/player-strategies";
import { boardNames } from "@/lib/board/boards";
import { gameUpdate } from "@/lib/game/game-update";
import { rowArt } from "@/lib/strategies/row-art";

/**
 * This one page is every player's: `/players/` with a username after it,
 * which `next.config.ts` sends here and the page reads in the browser. So
 * no address is named as the one to index in place of the others, and the
 * title here stands only until the player's name has come.
 */
export const metadata: Metadata = {
  title: "Mechabellum Player",
  description:
    "The Mechabellum strategies a player has saved and shared on Guidebellum, with their boards and their plans.",
  alternates: {},
};

// The page is the same for every player and is built once. Who the player
// is and what they have shared is asked for in the browser.
export default function PlayerPage() {
  return (
    <Suspense fallback={<PlayerStrategiesWaiting />}>
      <PlayerStrategies
        current={gameUpdate.name}
        boards={boardNames}
        art={rowArt}
      />
    </Suspense>
  );
}
