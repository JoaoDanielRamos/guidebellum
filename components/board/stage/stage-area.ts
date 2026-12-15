import type { CSSProperties } from "react";
import type { Area } from "@/lib/board/types";

/** Where an area sits on the stage, in grid squares. */
export function at({ column, row, columns, rows }: Area): CSSProperties {
  return {
    left: `calc(var(--cell) * ${column})`,
    top: `calc(var(--cell) * ${row})`,
    width: `calc(var(--cell) * ${columns})`,
    height: `calc(var(--cell) * ${rows})`,
  };
}
