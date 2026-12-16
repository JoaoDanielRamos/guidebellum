import { SIDE_LABEL } from "@/components/board/board-look";
import { at } from "@/components/board/stage/stage-area";
import { RunningNumber } from "@/components/ui/running-number";
import type { Side } from "@/lib/board/layout";
import { AGAINST, ringsOf, type Reach } from "@/lib/board/reach";
import type { Area } from "@/lib/board/types";

const RING: Record<Side, string> = {
  yours: "border-sky/80 bg-sky/5",
  enemy: "border-red-400/80 bg-red-400/5",
};

type RangeRingsProps = {
  reach: Reach;
  area: Area;
  side: Side;
  /** How many metres a square is. */
  metres: number;
  /** How many rows the stage has. */
  rows: number;
  /**
   * Set for a squad that stands on the board. Its rings then grow and shrink
   * to a new reach, where the rings of a squad under the pointer keep up
   * with it.
   */
  settled: boolean;
};

/**
 * How far a squad reaches, as a circle around its middle with the metres
 * written on it. A squad that reaches further in the air than on the ground,
 * or the other way, has a circle for each, and the one for aircraft is dashed.
 */
export function RangeRings({
  reach,
  area,
  side,
  metres,
  rows,
  settled,
}: RangeRingsProps) {
  const middle = {
    column: area.column + area.columns / 2,
    row: area.row + area.rows / 2,
  };
  // The metres are written where the ring faces the other half of the board.
  const facing = middle.row < rows / 2 ? 1 : -1;
  const glide = settled
    ? "transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none"
    : "";

  return ringsOf(reach).map(({ against, metres: range }) => {
    const radius = range / metres;
    // A ring that runs off the board is named at the board's edge.
    const row = Math.min(rows - 1, Math.max(1, middle.row + facing * radius));

    return (
      <div key={against === "air" ? "air" : "main"} aria-hidden>
        <div
          style={at({
            column: middle.column - radius,
            row: middle.row - radius,
            columns: radius * 2,
            rows: radius * 2,
          })}
          className={`pointer-events-none absolute z-20 rounded-full border ${
            against === "air" ? "border-dashed" : ""
          } ${RING[side]} ${glide}`}
        />
        {/* A point on the ring, with the words centred on it. */}
        <p
          style={at({ column: middle.column, row, columns: 0, rows: 0 })}
          className={`pointer-events-none absolute z-30 ${glide}`}
        >
          <span
            className={`absolute -translate-1/2 border bg-void/90 px-1 py-0.5 text-sm leading-none font-semibold whitespace-nowrap ${SIDE_LABEL[side]}`}
          >
            {AGAINST[against] && `${AGAINST[against]} `}
            <RunningNumber value={`${range} m`} />
          </span>
        </p>
      </div>
    );
  });
}
