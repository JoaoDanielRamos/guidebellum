import type { CSSProperties, ReactElement } from "react";
import { betweenFields, ROSTER_TEXT, SKY } from "@/components/board/board-look";
import { boardOf, fill, PictureBoard } from "@/components/board/picture/board";
import { picture } from "@/components/board/picture/files";
import { Roster, rowsFor, type Entry } from "@/components/board/picture/roster";
import { BODY, DISPLAY } from "@/components/board/picture/typefaces";
import {
  barOf,
  DISPLAY_SPACING,
  displayWidth,
  roomBeside,
  ROW,
  TILE_GAP,
} from "@/lib/board/bar";
import { boardUnits, buildings } from "@/lib/board/boards";
import { headline } from "@/lib/board/headline";
import { SIDES, type OpenLayout, type Side } from "@/lib/board/layout";
import { PICTURE } from "@/lib/board/picture-size";
import { standing } from "@/lib/board/placement";
import { DOMAIN, NAME, VOID } from "@/lib/site/site";

/** The site's mark and name, as the header has them. */
function Brand({ icon, size }: { icon: string; size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} width={size} height={size} alt="" />
      <div
        style={{
          display: "flex",
          marginLeft: size * 0.3,
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: size * 0.74,
          letterSpacing: "0.025em",
          lineHeight: 1,
          color: "transparent",
          backgroundImage: `linear-gradient(to bottom, #ffffff, ${SKY})`,
          backgroundClip: "text",
        }}
      >
        {NAME.toUpperCase()}
      </div>
    </div>
  );
}

type LabelProps = { children: string; color: string; size: number };

function Label({ children, color, size }: LabelProps) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: DISPLAY,
        fontSize: size,
        letterSpacing: `${DISPLAY_SPACING}em`,
        color,
        lineHeight: 1,
      }}
    >
      {children}
    </div>
  );
}

/** The frame the board sits in. */
const FRAME: CSSProperties = {
  display: "flex",
  border: "1px solid rgba(136,176,236,0.5)",
  boxShadow: "0 12px 40px rgba(0,0,0,0.6)",
};

/**
 * The picture of a shared board.
 *
 * A board with squads on both halves is drawn whole, on the right, with the
 * site's name, the board's and each side's units on the left. One with every
 * squad on one half is drawn as that half alone, nearly twice as large, with
 * every line of the grid and the squads' levels, under one row that has the
 * names and the units.
 */
export async function sharePicture(layout: OpenLayout): Promise<ReactElement> {
  const { on, at: seat } = layout;
  const board = await boardOf(
    layout,
    standing(layout.at, layout.built, buildings),
  );
  const { placed } = board;
  const icon = await picture("app/icon.svg");

  /** A side's units in the order of the game's collection screen. */
  const rosterOf = async (side: Side): Promise<Entry[]> =>
    Promise.all(
      boardUnits.flatMap((unit) => {
        const count = placed.filter(
          (one) => one.side === side && one.unit === unit,
        ).length;

        return count > 0
          ? picture(unit.thumbnail).then((face) => ({ unit, count, face }))
          : [];
      }),
    );
  const rosters = {
    yours: await rosterOf("yours"),
    enemy: await rosterOf("enemy"),
  };
  const sides = SIDES.filter((side) => rosters[side].length > 0);

  // Which half every squad is on, if there is one.
  const half = placed.every(({ area }) => area.row >= seat.field.row)
    ? { from: seat.field.row, count: seat.field.rows }
    : placed.every(
          ({ area }) => area.row + area.rows <= betweenFields(seat).row,
        )
      ? { from: seat.enemy.row, count: seat.enemy.rows }
      : undefined;

  let body: ReactElement;

  if (half) {
    const head = 78;
    const cell = Math.min(
      Math.floor(ROW.wide / seat.columns),
      Math.floor((PICTURE.height - 26 - head - 18 - 24) / half.count),
    );
    // The units have what the row has left between the site's name and the
    // board's, less the room kept clear on each side of them.
    const title = headline(on.name).toUpperCase();
    const bar = barOf(
      roomBeside(displayWidth(title, ROW.titleSize)),
      sides.map((side) => rosters[side].length),
    );

    body = (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: PICTURE.width,
          height: PICTURE.height,
          padding: "26px 24px 0",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: ROW.wide,
            height: head,
          }}
        >
          <Brand icon={icon} size={ROW.brandSize} />
          <div style={{ display: "flex", alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              {sides.map((side, index) => (
                <div
                  key={side}
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: index > 0 ? 5 : 0,
                  }}
                >
                  <Roster
                    entries={rosters[side]}
                    side={side}
                    size={bar.size}
                    gap={TILE_GAP}
                    across={bar.across[index]}
                    rows={bar.rows}
                  />
                </div>
              ))}
            </div>
            <div style={{ display: "flex", marginLeft: ROW.after }}>
              <Label color="#ffffff" size={ROW.titleSize}>
                {title}
              </Label>
            </div>
          </div>
        </div>
        <div style={{ ...FRAME, marginTop: 18 }}>
          <PictureBoard {...board} cell={cell} rows={half} />
        </div>
      </div>
    );
  } else {
    const cell = 9;
    const width = seat.columns * cell;
    const column = Math.min(520, PICTURE.width - width - 56 - 36 - 40);
    const size = 46;
    const gap = 6;
    const across = Math.floor((column + gap) / (size + gap));
    // There is room for four rows of units in all. A side that needs fewer
    // than two leaves the rest to the other.
    const needs = {
      yours: rowsFor(rosters.yours, across),
      enemy: rowsFor(rosters.enemy, across),
    };
    const rows = {
      yours: Math.min(needs.yours, Math.max(2, 4 - needs.enemy)),
      enemy: Math.min(needs.enemy, Math.max(2, 4 - needs.yours)),
    };

    body = (
      <div
        style={{
          display: "flex",
          width: PICTURE.width,
          height: PICTURE.height,
          padding: "36px 36px 36px 56px",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: column,
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <Brand icon={icon} size={Math.min(60, Math.floor(column / 8.4))} />
            <div
              style={{
                display: "flex",
                marginTop: 34,
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: 46,
                color: "#ffffff",
                lineHeight: 1,
              }}
            >
              {headline(on.name)}
            </div>
            {sides.map((side, index) => (
              <div
                key={side}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  marginTop: index > 0 ? 22 : 40,
                }}
              >
                <Label color={ROSTER_TEXT[side]} size={18}>
                  {side === "yours" ? "YOURS" : "ENEMY"}
                </Label>
                <div style={{ display: "flex", marginTop: 10 }}>
                  <Roster
                    entries={rosters[side]}
                    side={side}
                    size={size}
                    gap={gap}
                    across={across}
                    rows={rows[side]}
                  />
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: BODY,
              fontWeight: 500,
              fontSize: 24,
              color: "#9aa9d1",
              lineHeight: 1,
            }}
          >
            {DOMAIN}
          </div>
        </div>
        <div style={FRAME}>
          <PictureBoard {...board} cell={cell} />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: PICTURE.width,
        height: PICTURE.height,
        backgroundColor: VOID,
      }}
    >
      {/* The light the site's pages have at their top, and a line of its
          colour along the foot. */}
      <div
        style={{
          ...fill,
          backgroundImage:
            "radial-gradient(120% 80% at 50% -10%, rgba(41,73,124,0.55), rgba(11,13,19,0) 60%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: PICTURE.width,
          height: 4,
          backgroundColor: "#88b0ec",
        }}
      />
      {body}
    </div>
  );
}
