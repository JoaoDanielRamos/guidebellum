import { catalog } from "@/lib/board/boards";
import { EVERY_PART } from "@/lib/board/every-part";
import type { OpenLayout } from "@/lib/board/layout";
import { openCode } from "@/lib/board/tables";
import { reinforcements } from "@/lib/game/reinforcements";
import { towerUpgrades } from "@/lib/game/tower-upgrades";
import {
  missingParts,
  partsOf,
  type PartsData,
  type StrategyParts,
} from "@/lib/strategies/parts";
import { LIST_BOARDS } from "@/lib/strategies/rules";

/** What the game has, as a strategy's parts are read against it. */
const data: PartsData = {
  units: catalog.units,
  towerUpgrades: towerUpgrades.map(({ id, center }) => ({ id, center })),
  categories: new Map(reinforcements.map(({ id, category }) => [id, category])),
};

/**
 * What a strategy's page shows, read from its board's code, with the layout
 * itself for the board to be drawn from. Nothing for a code that is no board.
 */
export function strategyPartsOf(
  code: string,
): (StrategyParts & { layout: OpenLayout }) | undefined {
  const layout = openCode(code);

  return layout && { ...partsOf(layout, data), layout };
}

// Everything set in the planner shows on a strategy's page. The board with
// one of everything is read here as a strategy, and the build stops when a
// part of it comes out empty: that part would go unshown on every page.
const every = strategyPartsOf(EVERY_PART);
const missing = every ? missingParts(every) : ["all of it"];
if (missing.length > 0) {
  throw new Error(
    `A strategy read from the board with one of everything lacks: ${missing.join(", ")}`,
  );
}

// The list's address names the boards itself. One that only the game has could
// not be picked there, so the build stops until it is named too.
const unlisted = catalog.boards.find(
  ({ id }) => !LIST_BOARDS.some((known) => known === id),
);
if (unlisted) {
  throw new Error(
    `The list of strategies does not know "${unlisted.id}". Add it to LIST_BOARDS in lib/strategies/rules.ts.`,
  );
}
