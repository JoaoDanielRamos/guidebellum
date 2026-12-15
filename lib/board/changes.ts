import type { Built, Layout, OpenLayout, Side } from "@/lib/board/layout";
import type { Catalog } from "@/lib/board/layout-text";
import type { Board, Building, Seat } from "@/lib/board/types";
import { carried, fitted, mirrored, rebuilt, standing } from "./placement.ts";

/*
 * What becomes of a layout when the ground under it changes. Each answers
 * with the parts of the layout that are different, with the squads that can
 * still stand: no squad can stand on a building or on ground the board lacks.
 */

/** The squares the buildings take on a seat. */
function blockedOn(
  seat: Seat,
  built: Record<Side, Built>,
  { buildings }: Catalog,
) {
  return standing(seat, built, buildings).map(({ area }) => area);
}

/** The layout on another board, seen from the same side where it has one. */
export function onOtherBoard(
  { at, squads, built }: OpenLayout,
  board: Board,
  catalog: Catalog,
): Partial<Layout> {
  const seat = board.seats.find(({ id }) => id === at.id) ?? board.seats[0];
  const nextBuilt = rebuilt(built, seat);

  return {
    board: board.id,
    seat: seat.id,
    built: nextBuilt,
    squads: fitted(
      seat,
      carried(squads, at, seat),
      catalog.units,
      blockedOn(seat, nextBuilt, catalog),
    ),
  };
}

/**
 * The layout seen from the other side of the same board. That is its mirror
 * image, so the squads are mirrored too, and so are the buildings.
 */
export function onOtherSeat(
  { at, squads, built }: OpenLayout,
  seat: Seat,
  catalog: Catalog,
): Partial<Layout> {
  const nextBuilt = rebuilt(built, seat, { mirrored: true });

  return {
    seat: seat.id,
    built: nextBuilt,
    squads: fitted(
      seat,
      mirrored(squads, at, catalog.units),
      catalog.units,
      blockedOn(seat, nextBuilt, catalog),
    ),
  };
}

/** The layout with other buildings on one side. */
export function withBuilt(
  { at, squads, built }: OpenLayout,
  side: Side,
  change: Partial<Built>,
  catalog: Catalog,
): Pick<Layout, "built" | "squads"> {
  const nextBuilt = { ...built, [side]: { ...built[side], ...change } };

  return {
    built: nextBuilt,
    squads: fitted(
      at,
      squads,
      catalog.units,
      blockedOn(at, nextBuilt, catalog),
    ),
  };
}

/**
 * The buildings of a side with one put up, or taken down if it stands. A spot
 * holds one building, so a cannon takes the place of the other. They come in
 * the order the game lists them, however they were put up.
 */
export function withBuilding(
  ids: string[],
  building: Building,
  { buildings }: Catalog,
): string[] {
  const next = ids.filter(
    (id) => buildings.find((other) => other.id === id)?.site !== building.site,
  );
  if (!ids.includes(building.id)) next.push(building.id);

  return buildings.flatMap(({ id }) => (next.includes(id) ? id : []));
}
