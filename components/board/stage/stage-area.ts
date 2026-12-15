import type { CSSProperties } from "react";
import type { Area } from "@/lib/board/types";

/** How large a square is drawn at most, in rem. */
export const LARGEST_SQUARE = 1.125;

/** Where an area sits on the stage, in grid squares. */
export function at({ column, row, columns, rows }: Area): CSSProperties {
  return {
    left: `calc(var(--cell) * ${column})`,
    top: `calc(var(--cell) * ${row})`,
    width: `calc(var(--cell) * ${columns})`,
    height: `calc(var(--cell) * ${rows})`,
  };
}
