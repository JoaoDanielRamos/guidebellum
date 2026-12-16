import type { CSSProperties } from "react";
import {
  ARROWS,
  betweenFields,
  marksOf,
  PAD_LETTER,
  SIDE_LOOK,
  type Marks,
} from "@/components/board/board-look";
import { at } from "@/components/board/stage/stage-area";
import { ChevronDownIcon } from "@/components/ui/icons";
import type { Side } from "@/lib/board/layout";
import { groundsOf } from "@/lib/board/placement";
import type { Area, Seat } from "@/lib/board/types";

/**
 * The deployment grid: a faint line a square, as the game draws its own, with
 * nothing to set every fifth square apart.
 */
const GRID: CSSProperties = {
  backgroundImage: [
    "linear-gradient(to right, var(--line) 1px, transparent 1px)",
    "linear-gradient(to bottom, var(--line) 1px, transparent 1px)",
  ].join(","),
  backgroundSize: ["var(--cell) 100%", "100% var(--cell)"].join(","),
};

/** The name of a flank, written across it. */
const FLANK: Record<Side, { name: string; tone: string }> = {
  yours: { name: "Your flank", tone: "text-text-dim/80" },
  enemy: { name: "Enemy flank", tone: "text-red-300/75" },
};

/** The edge around each half of a board that is only looked at. */
const EDGE: Record<Side, string> = {
  yours: "border-edge-bright/55",
  enemy: "border-[rgb(248_113_113/0.5)]",
};

type GroundProps = {
  area: Area;
  side: Side;
  /** A flank has its name on it, top to bottom. A field is named beside it. */
  flank: boolean;
};

/**
 * A flank's name is written across its grid, whose lines would run straight
 * through the letters and are too close to them in brightness. These shadows
 * put the ground's own colour, the lines left out, two pixels around every
 * letter.
 */
const AROUND = [-2, -1, 0, 1, 2];
const CLEAR_OF_LINES = AROUND.flatMap((x) =>
  AROUND.map((y) => `${x}px ${y}px var(--ground)`),
).join(", ");

/** A field or a flank: gridded ground a squad can stand on. */
function Ground({ area, side, flank }: GroundProps) {
  return (
    <div
      style={{ ...at(area), ...GRID }}
      className={`absolute grid place-items-center border-r border-b border-(--line) ${SIDE_LOOK[side].ground.page}`}
    >
      {flank && (
        <p
          style={{ textShadow: CLEAR_OF_LINES }}
          className={`font-display text-sm tracking-widest uppercase [writing-mode:vertical-rl] sm:text-base ${FLANK[side].tone}`}
        >
          {FLANK[side].name}
        </p>
      )}
    </div>
  );
}

/**
 * What the game paints on a field to find its middle by. All of it lies on
 * the ground, under whatever stands on the field.
 */
function FieldMarks({ side, line, arrows, down, pad }: Marks) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 ${SIDE_LOOK[side].mark.page}`}
    >
      <div
        style={at(line)}
        className="absolute border-l border-dashed border-current"
      />
      <svg
        viewBox={`0 0 ${ARROWS.width} ${ARROWS.height}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={ARROWS.stroke}
        style={at(arrows)}
        className={`absolute ${down ? "rotate-180" : ""}`}
      >
        {ARROWS.lines.map((points) => (
          <polyline key={points} points={points} />
        ))}
      </svg>
      <div style={at(pad)} className="absolute grid place-items-center">
        <span
          style={{ fontSize: `calc(var(--cell) * ${PAD_LETTER})` }}
          className="font-display leading-none"
        >
          H
        </span>
      </div>
    </div>
  );
}

type StageGroundProps = {
  seat: Seat;
  /** Looked at, the two halves stand apart, each with an edge around it. */
  readOnly: boolean;
};

/**
 * All that lies on a board before anything stands on it: the fields and the
 * flanks, what the game paints on them, and their names.
 */
export function StageGround({ seat, readOnly }: StageGroundProps) {
  return (
    <>
      {groundsOf(seat).map(({ name, side, area }) => (
        <Ground
          key={name}
          area={area}
          side={side}
          flank={name.includes("flank")}
        />
      ))}

      {readOnly &&
        (["enemy", "yours"] as const).map((side) => {
          const { row, rows } = side === "yours" ? seat.field : seat.enemy;

          return (
            <div
              key={side}
              aria-hidden
              style={at({ column: 0, row, columns: seat.columns, rows })}
              className={`pointer-events-none absolute border ${EDGE[side]}`}
            />
          );
        })}

      {marksOf(seat).map((marks) => (
        <FieldMarks key={marks.side} {...marks} />
      ))}

      {/* The fields are named on the ground between them, where no squad can stand on the words. */}
      <p
        style={at(betweenFields(seat))}
        className={`absolute flex items-center gap-6 px-1.5 font-display text-xs leading-none tracking-widest uppercase ${
          // Away from the end that names the teammate.
          !seat.ally
            ? "justify-center"
            : seat.ally.side === "left"
              ? "justify-end"
              : "justify-start"
        }`}
      >
        <span
          className={`flex items-center gap-1 ${SIDE_LOOK.enemy.fieldName.page}`}
        >
          <ChevronDownIcon className="size-3.5 rotate-180" />
          Enemy field
        </span>
        <span
          className={`flex items-center gap-1 ${SIDE_LOOK.yours.fieldName.page}`}
        >
          <ChevronDownIcon className="size-3.5" />
          Your field
        </span>
      </p>

      {seat.ally && (
        <>
          {/* The edge of the field the teammate is beyond. */}
          <div
            style={at({
              ...seat.field,
              column:
                seat.ally.side === "left"
                  ? seat.field.column
                  : seat.field.column + seat.field.columns,
              columns: 0,
            })}
            className={`absolute z-10 w-0.5! bg-ice ${
              seat.ally.side === "left" ? "" : "-ml-0.5"
            }`}
          />
          {/* Named at its end of the ground between the two fields. */}
          <p
            style={at(betweenFields(seat))}
            className={`absolute flex items-center gap-1 px-1.5 font-display text-xs leading-none tracking-widest text-ice uppercase ${
              seat.ally.side === "left" ? "" : "flex-row-reverse"
            }`}
          >
            <ChevronDownIcon
              className={`size-3.5 ${
                seat.ally.side === "left" ? "rotate-90" : "-rotate-90"
              }`}
            />
            Teammate
          </p>
        </>
      )}
    </>
  );
}
