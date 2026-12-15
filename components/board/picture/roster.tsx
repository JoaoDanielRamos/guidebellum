import type { CSSProperties } from "react";
import { SIDE_LOOK, SKY } from "@/components/board/board-look";
import { PORTRAIT_GROUND } from "@/components/board/picture/board";
import { BODY } from "@/components/board/picture/typefaces";
import type { Side } from "@/lib/board/layout";
import type { BoardUnit } from "@/lib/board/types";

/** What is written of a side beside its units. */
export const ROSTER_TEXT: Record<Side, string> = {
  yours: SKY,
  enemy: "#ffa2a2",
};

/** A unit one side has on the board, and how many squads of it. */
export type Entry = { unit: BoardUnit; count: number; face: string };

type RosterProps = {
  entries: Entry[];
  side: Side;
  /** How many pixels a portrait is, and how many are between two. */
  size: number;
  gap: number;
  /** How many portraits a row takes, and how many rows there is room for. */
  across: number;
  rows: number;
};

/**
 * The units of one side, each once with its count. Where there are more than
 * the room takes, the last place says how many are left out.
 */
export function Roster({
  entries,
  side,
  size,
  gap,
  across,
  rows,
}: RosterProps) {
  const room = across * rows;
  const shown = entries.length > room ? entries.slice(0, room - 1) : entries;
  const more = entries.length - shown.length;
  const tile: CSSProperties = {
    display: "flex",
    position: "relative",
    width: size,
    height: size,
    border: `1px solid ${SIDE_LOOK[side].squad.picture.border}`,
    backgroundColor: PORTRAIT_GROUND,
  };
  const number: CSSProperties = {
    fontFamily: BODY,
    fontWeight: 600,
    fontSize: Math.round(size * 0.36),
    lineHeight: 1.15,
    color: "#ffffff",
  };

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        width: across * (size + gap),
        marginBottom: -gap,
      }}
    >
      {shown.map(({ unit, count, face }) => (
        <div
          key={unit.slug}
          style={{ ...tile, margin: `0 ${gap}px ${gap}px 0` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={face} width={size - 2} height={size - 2} alt="" />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: size - 2,
              height: size - 2,
              backgroundColor: SIDE_LOOK[side].squad.picture.wash,
            }}
          />
          {count > 1 && (
            <div
              style={{
                ...number,
                position: "absolute",
                right: 0,
                bottom: 0,
                display: "flex",
                padding: "0 4px",
                backgroundColor: "rgba(11,13,19,0.9)",
              }}
            >
              {`×${count}`}
            </div>
          )}
        </div>
      ))}
      {more > 0 && (
        <div
          style={{
            ...tile,
            ...number,
            margin: `0 ${gap}px ${gap}px 0`,
            alignItems: "center",
            justifyContent: "center",
            color: ROSTER_TEXT[side],
          }}
        >
          {`+${more}`}
        </div>
      )}
    </div>
  );
}

/** How many rows a roster of that many units takes. */
export function rowsFor(entries: Entry[], across: number): number {
  return Math.ceil(entries.length / across);
}
