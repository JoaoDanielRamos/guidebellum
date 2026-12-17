import type { Built, Side } from "@/lib/board/layout";
import type { Area, Seat } from "@/lib/board/types";
import { halfOf } from "./placement.ts";

/** The one building Update 2.2 left in the game, by its id. */
export const WALL = "defensive-wall";

/** A place a player's wall can stand. */
export type WallSpot = {
  /** Seen from the player's end. Where there is one spot, the wall is only on. */
  name: "Left" | "Right" | "On";
  /** The way round the player's buildings are while the wall is here. */
  reversed: boolean;
  area: Area;
};

/** A player's wall on a seat. */
export type Wall = {
  /** Whether it stands. A player can sell it. */
  isUp: boolean;
  /** Where it stands, or where it stood before it was taken down. */
  spot: WallSpot;
  /** Everywhere it can stand, left to right. */
  spots: WallSpot[];
};

/** The wall of one side, for the switch beside the board and for the board. */
export function wallOf(seat: Seat, side: Side, { ids, reversed }: Built): Wall {
  const { sites } = halfOf(seat, side);
  const areas = sites.map(({ wall }) => wall);
  const leftmost = Math.min(...areas.map(({ column }) => column));

  const spots = areas
    .map(
      (area, way): WallSpot => ({
        name:
          areas.length === 1
            ? "On"
            : area.column === leftmost
              ? "Left"
              : "Right",
        reversed: way === 1,
        area,
      }),
    )
    .sort((one, other) => one.area.column - other.area.column);

  return {
    isUp: ids.includes(WALL),
    spot: spots.find((spot) => spot.reversed === reversed) ?? spots[0],
    spots,
  };
}
