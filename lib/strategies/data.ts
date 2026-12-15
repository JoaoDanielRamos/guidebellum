import { catalog, type Board, type Seat } from "@/lib/board/boards";
import { unpackLayout } from "@/lib/board/code";
import { EVERY_PART } from "@/lib/board/every-part";
import { readLayout, writeLayout, type Layout } from "@/lib/board/placement";
import { tables } from "@/lib/board/tables";
import { reinforcements } from "@/lib/game/reinforcements";
import { towerUpgrades } from "@/lib/game/tower-upgrades";
import {
  missingParts,
  partsOf,
  type PartsData,
  type StrategyParts,
} from "@/lib/strategies/parts";

/** What the game has, as a strategy's parts are read against it. */
const data: PartsData = {
  units: catalog.units,
  towerUpgrades: towerUpgrades.map(({ id, center }) => ({ id, center })),
  categories: new Map(reinforcements.map(({ id, category }) => [id, category])),
};

/**
 * What a strategy's page shows, read from its board's code the way the
 * planner opens a link, with the layout itself for the board to be drawn
 * from. Nothing for a code that is no board.
 */
export function strategyPartsOf(
  code: string,
): (StrategyParts & { layout: Layout & { on: Board; at: Seat } }) | undefined {
  const packed = unpackLayout(code, tables);
  if (!packed) return undefined;

  const layout = readLayout(writeLayout(packed), catalog);

  return { ...partsOf(layout, data), layout };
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
