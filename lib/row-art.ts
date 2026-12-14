import { THUMB } from "@/lib/board-preview";
import { boards } from "@/lib/boards";
import { specialists } from "@/lib/openings";
import type { RowArt } from "@/lib/strategy-list";
import { units } from "@/lib/units";

/**
 * The names and pictures the rows of a list draw. A page hands this to its
 * list, and the rest of the game's data stays on the server.
 */
export const rowArt: RowArt = {
  units: Object.fromEntries(
    units.map(({ slug, name, strip, chip }) => [slug, { name, strip, chip }]),
  ),
  specialists: Object.fromEntries(
    specialists.map(({ id, name, face }) => [id, { name, face }]),
  ),
  thumb: THUMB,
};

/** The boards a strategy can be on, in the order they are offered. */
export const boardNames = boards.map(({ id, name }) => ({ id, name }));
