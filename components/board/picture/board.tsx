import type { CSSProperties } from "react";
import {
  betweenFields,
  glowOf,
  ICE,
  marksOf,
  PAD_LETTER,
  SIDE_LOOK,
  TOWER,
} from "@/components/board/board-look";
import { picture } from "@/components/board/picture/files";
import {
  groundOf,
  smallGround,
  type Rows,
  type Small,
} from "@/components/board/picture/ground";
import { BODY, DISPLAY } from "@/components/board/picture/typefaces";
import { buildings, catalog } from "@/lib/board/boards";
import {
  SIDES,
  type OpenLayout,
  type Side,
  type Squad,
} from "@/lib/board/layout";
import {
  footprintOf,
  sideOf,
  standing,
  type Standing,
} from "@/lib/board/placement";
import type { Area, BoardUnit, Seat } from "@/lib/board/types";
import { VOID } from "@/lib/site/site";

// The drawing is made by a library that reads inline styles and no classes,
// and lays out with flex only. So the board of `BoardStage` is drawn again
// here, to the one look both have. See `board-look.ts`.

/**
 * Past this many squads they are drawn as plain tiles in their side's
 * colour. A portrait each is what takes the time, and no board from a match
 * comes near this.
 */
const MOST_PORTRAITS = 120;

/** What is under a portrait until it is drawn. */
export const PORTRAIT_GROUND = "#10131c";

/** Over the whole of what it stands in. */
export const fill: CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  width: "100%",
  height: "100%",
};

type ChevronProps = { size: number; color: string; turn?: number };

/**
 * The arrowhead the board has beside a field's name. It points down unless
 * turned.
 */
function Chevron({ size, color, turn = 0 }: ChevronProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ transform: `rotate(${turn}deg)` }}
    >
      <path fill="none" stroke={color} strokeWidth="3" d="m5 9 7 7 7-7" />
    </svg>
  );
}

type Placed = {
  squad: Squad;
  unit: BoardUnit;
  area: Area;
  side: Side;
  /** Nothing where the squad is drawn as a plain tile. */
  face?: string;
};

export type BoardProps = {
  seat: Seat;
  placed: Placed[];
  stood: (Standing & { face: string })[];
  towers: { area: Area; side: Side; face: string }[];
  /** How many pixels a square is. */
  cell: number;
  /** The rows to show, where it is not all of them. */
  rows?: Rows;
  fine: boolean;
  /** Whether a squad above level 1 shows its level. */
  levels: boolean;
  /** Set for the small picture. See `Small`. */
  small?: Small;
};

/** A board as a picture draws it. */
export function PictureBoard({
  seat,
  placed,
  stood,
  towers,
  cell,
  rows,
  fine,
  levels,
  small,
}: BoardProps) {
  const shown = rows ?? { from: 0, count: seat.rows };
  // Nothing is cut off at the board's edge: cutting made every squad many
  // times slower to draw. So only what is on the rows shown is drawn at all.
  const isShown = (area: Area) =>
    area.row >= shown.from && area.row + area.rows <= shown.from + shown.count;
  const standingTowers = towers.filter(({ area }) => isShown(area));
  const standingBuildings = stood.filter(({ area }) => isShown(area));
  const line = small?.line ?? 1;
  // How far in from the picture's left the board's first column is.
  const shift = (small?.shift ?? 0) * cell;
  const at = (area: Area): CSSProperties => ({
    position: "absolute",
    left: shift + area.column * cell,
    top: (area.row - shown.from) * cell,
    width: area.columns * cell,
    height: area.rows * cell,
  });
  const { zoom } = TOWER.image.picture;
  const width = (small?.columns ?? seat.columns) * cell;
  const height = shown.count * cell;
  const between = betweenFields(seat);
  const lettering = Math.min(between.rows * cell * 0.6, 12 * line);
  const name: CSSProperties = {
    display: "flex",
    alignItems: "center",
    fontFamily: DISPLAY,
    fontSize: lettering,
    letterSpacing: "0.1em",
    lineHeight: 1,
  };
  const strip: CSSProperties = {
    position: "absolute",
    left: 0,
    top: between.row * cell,
    width,
    height: between.rows * cell,
    padding: "0 8px",
  };

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width,
        height,
        backgroundColor: VOID,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={
          small
            ? smallGround(seat, cell, small)
            : groundOf(seat, cell, fine, shown)
        }
        width={width}
        height={height}
        style={{ position: "absolute", left: 0, top: 0 }}
        alt=""
      />

      {/* The H between each two towers, in the site's own typeface. */}
      {small &&
        marksOf(seat).map(({ side, pad }) => (
          <div
            key={side}
            style={{
              ...at(pad),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: SIDE_LOOK[side].mark.picture,
              fontFamily: DISPLAY,
              fontSize: cell * PAD_LETTER,
              lineHeight: 1,
            }}
          >
            H
          </div>
        ))}

      {/* The fields are named on the ground between them, away from the end
          that names the teammate. */}
      {!rows && (
        <div
          style={{
            ...strip,
            display: "flex",
            alignItems: "center",
            justifyContent: !seat.ally
              ? "center"
              : seat.ally.side === "left"
                ? "flex-end"
                : "flex-start",
          }}
        >
          <div
            style={{
              ...name,
              ...SIDE_LOOK.enemy.fieldName.picture,
              marginRight: 24,
            }}
          >
            <Chevron
              size={lettering}
              color={SIDE_LOOK.enemy.fieldName.picture.color}
              turn={180}
            />
            <div style={{ display: "flex", marginLeft: 4 }}>ENEMY FIELD</div>
          </div>
          <div style={{ ...name, ...SIDE_LOOK.yours.fieldName.picture }}>
            <Chevron
              size={lettering}
              color={SIDE_LOOK.yours.fieldName.picture.color}
            />
            <div style={{ display: "flex", marginLeft: 4 }}>YOUR FIELD</div>
          </div>
        </div>
      )}

      {seat.ally && isShown(seat.field) && (
        // The edge of the field the teammate is beyond.
        <div
          style={{
            ...at(seat.field),
            left:
              shift +
              (seat.ally.side === "left"
                ? seat.field.column * cell
                : (seat.field.column + seat.field.columns) * cell - 2 * line),
            width: 2 * line,
            backgroundColor: ICE,
          }}
        />
      )}
      {seat.ally && !rows && (
        <div
          style={{
            ...strip,
            ...name,
            color: ICE,
            flexDirection: seat.ally.side === "left" ? "row" : "row-reverse",
          }}
        >
          <Chevron
            size={lettering}
            color={ICE}
            turn={seat.ally.side === "left" ? 90 : -90}
          />
          <div style={{ display: "flex", margin: "0 4px" }}>TEAMMATE</div>
        </div>
      )}

      {/* The light around a tower runs past the board's edge, and it is the
          one thing cut off there. */}
      <div style={{ ...fill, display: "flex", overflow: "hidden" }}>
        {standingTowers.map(({ area, side }, index) => (
          <div
            key={index}
            style={{
              ...at(glowOf(area)),
              borderRadius: "50%",
              backgroundImage: SIDE_LOOK[side].glow.picture,
            }}
          />
        ))}
      </div>

      {standingTowers.map(({ area, face }, index) => (
        <div
          key={`tower${index}`}
          style={{
            ...at(area),
            display: "flex",
            overflow: "hidden",
            border: `2px solid ${TOWER.plate.picture.border}`,
            backgroundImage: TOWER.plate.picture.backgroundImage,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={face}
            width={(area.columns * cell - 4) * zoom}
            height={(area.rows * cell - 4) * zoom}
            alt=""
            style={{
              position: "absolute",
              left: ((area.columns * cell - 4) * (1 - zoom)) / 2,
              top: 0,
            }}
          />
        </div>
      ))}

      {standingBuildings.map(({ building, side, area, face }, index) =>
        building.blocks > 1 ? (
          <div key={`built${index}`} style={{ ...at(area), display: "flex" }}>
            {Array.from({ length: building.blocks }, (_, block) => (
              <div
                key={block}
                style={{
                  flex: 1,
                  border: `${line}px solid ${VOID}`,
                  backgroundImage: SIDE_LOOK[side].wall.picture,
                }}
              />
            ))}
          </div>
        ) : (
          <div
            key={`built${index}`}
            style={{
              ...at(area),
              display: "flex",
              border: `2px solid ${SIDE_LOOK[side].building.picture.border}`,
              backgroundColor: SIDE_LOOK[side].building.picture.fill,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={face}
              width={area.columns * cell - 4}
              height={area.rows * cell - 4}
              alt=""
            />
            <div
              style={{
                ...fill,
                backgroundColor: SIDE_LOOK[side].building.picture.wash,
              }}
            />
          </div>
        ),
      )}

      {placed.map(({ squad, area, side, face }, index) => {
        const w = area.columns * cell;
        const h = area.rows * cell;
        const short = Math.min(w, h);
        const level = squad.level ?? 1;
        const look = SIDE_LOOK[side].squad.picture;

        return (
          // A squad's two edges, the dark one and its side's inside it, are
          // boxes one inside the other, each a pixel larger all round. As a
          // shadow and a border they took most of the drawing's time.
          <div
            key={`squad${index}`}
            style={{
              position: "absolute",
              left: shift + area.column * cell - 1,
              top: (area.row - shown.from) * cell - 1,
              width: w + 2,
              height: h + 2,
              display: "flex",
              padding: 1,
              backgroundColor: VOID,
            }}
          >
            <div
              style={{
                display: "flex",
                width: w,
                height: h,
                padding: line,
                backgroundColor: look.border,
              }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  width: w - 2 * line,
                  height: h - 2 * line,
                  backgroundColor: face ? PORTRAIT_GROUND : look.fill,
                }}
              >
                {face && w !== h && (
                  // A squad that is not square has the portrait whole in
                  // its middle, over the same portrait filling it, dimmed.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={face}
                    width={w - 2 * line}
                    height={h - 2 * line}
                    alt=""
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      objectFit: "cover",
                      opacity: 0.5,
                    }}
                  />
                )}
                {face && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={face}
                    width={short - 2 * line}
                    height={short - 2 * line}
                    alt=""
                    style={{
                      position: "absolute",
                      left: (w - short) / 2,
                      top: (h - short) / 2,
                    }}
                  />
                )}
                {face && side === "enemy" && (
                  <div style={{ ...fill, backgroundColor: look.wash }} />
                )}
                {levels && level > 1 && (
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      bottom: 0,
                      minWidth: cell,
                      height: cell,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "rgba(11,13,19,0.85)",
                      color: "#ebaf5a",
                      fontFamily: BODY,
                      fontWeight: 600,
                      fontSize: cell * 0.95,
                      lineHeight: 1,
                    }}
                  >
                    {level}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * What the board of a layout is drawn from: its squads, its buildings and
 * the towers, each with its picture. `emptyEnemy` leaves the enemy's
 * buildings out, for a board whose author set nothing on that side. The two
 * towers every board has stay.
 */
export async function boardOf(
  layout: OpenLayout,
  emptyEnemy = false,
): Promise<Pick<BoardProps, "seat" | "placed" | "stood" | "towers">> {
  const { at: seat, squads, built } = layout;
  const withFaces = squads.length <= MOST_PORTRAITS;

  const placed: Placed[] = await Promise.all(
    squads.flatMap((squad) => {
      const unit = catalog.units.get(squad.unit);
      if (!unit) return [];

      const one = {
        squad,
        unit,
        area: { ...squad, ...footprintOf(unit, squad.turned) },
        side: sideOf(seat, squad),
      };
      return withFaces
        ? picture(unit.thumbnail).then((face) => ({ ...one, face }))
        : one;
    }),
  );
  const stood = await Promise.all(
    standing(seat, built, buildings)
      .filter(({ side }) => !(emptyEnemy && side === "enemy"))
      .map(async (one) => ({
        ...one,
        face: await picture(one.building.icon),
      })),
  );
  const towers = await Promise.all(
    SIDES.flatMap((side) =>
      (side === "yours" ? seat.towers : seat.enemyTowers).map(
        async (tower) => ({
          area: tower,
          side,
          face: await picture(`/site/${tower.kind}.png`),
        }),
      ),
    ),
  );

  return { seat, placed, stood, towers };
}
