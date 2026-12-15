import type { CSSProperties, ReactElement } from "react";
import {
  barOf,
  displayWidth,
  roomBeside,
  ROW,
  TILE_GAP,
} from "@/lib/board/bar";
import { boardUnits, buildings, catalog } from "@/lib/board/boards";
import type { Side, Squad } from "@/lib/board/layout";
import {
  footprintOf,
  sideOf,
  standing,
  type Standing,
} from "@/lib/board/placement";
import { THUMB, type Preview } from "@/lib/board/preview";
import type { Area, BoardUnit, Seat } from "@/lib/board/types";
import { isEnemyUntouched } from "@/lib/strategies/parts";
import { picture } from "./files";

// The drawing is made by a library that reads inline styles and no classes,
// and lays out with flex only. So the board is drawn again here, to the look
// of `BoardStage`, and every colour below is one of the site's written out.

/** The size a link's picture is asked for by the sites that show one. */
export const WIDTH = 1200;
export const HEIGHT = 630;

/**
 * Past this many squads they are drawn as plain tiles in their side's
 * colour. A portrait each is what takes the time, and no board from a match
 * comes near this.
 */
const MOST_PORTRAITS = 120;

const VOID = "#0b0d13";
const ICE = "#9fb3f2";
const SKY = "#a8c8fd";
const TONES = {
  yours: {
    ground: "#131a2e",
    bright: "rgba(136,176,236,0.4)",
    line: "rgba(77,92,128,0.45)",
    border: SKY,
    fill: ICE,
    text: SKY,
    builtEdge: "#ffffff",
    wall: ["#ffffff", "#88b0ec"],
    glow: "rgba(168,200,253,0.3)",
    wash: "transparent",
  },
  enemy: {
    ground: "#231017",
    bright: "rgba(248,113,113,0.3)",
    line: "rgba(248,113,113,0.16)",
    border: "#fb2c36",
    fill: "#ffc9c9",
    text: "#ffa2a2",
    builtEdge: "#ffe2e2",
    wall: ["#ffc9c9", "#fb2c36"],
    glow: "rgba(248,113,113,0.3)",
    // Over a portrait, so a squad of one shows its side too.
    wash: "rgba(251,44,54,0.25)",
  },
} as const;

/** A tower's gold plate, and how much larger than it its picture is. */
const PLATE = "radial-gradient(circle at 50% 40%, #ffd27a, #fd8b20)";
const ZOOM = 1.2;

const DISPLAY = "Xolonium";
const BODY = "Barlow Condensed";

const fill: CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  width: "100%",
  height: "100%",
};

/** The rows of a board that are drawn. */
type Rows = { from: number; count: number };

/**
 * The ground of a seat with its grid, as one drawing of the rows asked for.
 * `fine` has a line for every square, and without it there is one every
 * five, which is what stays readable when a square is a few pixels.
 */
function groundOf(seat: Seat, cell: number, fine: boolean, rows: Rows): string {
  const grounds: [Area, Side][] = [
    [seat.enemy, "enemy"],
    ...seat.flanks.map((flank): [Area, Side] => [flank, "yours"]),
    [seat.field, "yours"],
    ...seat.enemyFlanks.map((flank): [Area, Side] => [flank, "enemy"]),
  ];
  const width = seat.columns * cell;
  const height = seat.rows * cell;
  const parts = [`<rect width="${width}" height="${height}" fill="${VOID}"/>`];

  for (const [area, side] of grounds) {
    const tone = TONES[side];
    const x = area.column * cell;
    const y = area.row * cell;
    const w = area.columns * cell;
    const h = area.rows * cell;
    parts.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tone.ground}"/>`,
    );

    for (let column = 0; column <= area.columns; column++) {
      const bright = column % 5 === 0;
      if (!bright && !fine) continue;
      parts.push(
        `<rect x="${x + column * cell}" y="${y}" width="1" height="${h}" fill="${bright ? tone.bright : tone.line}"/>`,
      );
    }
    for (let row = 0; row <= area.rows; row++) {
      const bright = row % 5 === 0;
      if (!bright && !fine) continue;
      parts.push(
        `<rect x="${x}" y="${y + row * cell}" width="${w}" height="1" fill="${bright ? tone.bright : tone.line}"/>`,
      );
    }
  }

  const shown = rows.count * cell;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${shown}" viewBox="0 ${rows.from * cell} ${width} ${shown}">${parts.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/**
 * What the small picture draws its own way. Every one is `columns` squares
 * across, as the widest board is, with the board `shift` squares in from the
 * left. It is shown smaller than it is drawn, so its lines are `line` pixels
 * thick.
 */
type Small = { columns: number; shift: number; line: number };

/**
 * The teammate's side, which lies beside a board narrower than the small
 * picture: ground and lines at about half the strength of the board's own.
 */
const BESIDE = {
  yours: { ground: "rgba(23,32,58,0.32)", line: "rgba(77,92,128,0.2)" },
  enemy: { ground: "rgba(251,44,54,0.045)", line: "rgba(248,113,113,0.07)" },
} as const;

/** The colour of what the game paints on a field. */
const MARKS = {
  yours: "rgba(136,176,236,0.6)",
  enemy: "rgba(248,113,113,0.55)",
} as const;

/** Half the side of the room the H between the towers has, in squares. */
const PAD = 3;

/**
 * Where a field has its landing pad: the middle between its two towers, in
 * squares. A field cut short on one side does not share that middle.
 */
function padOf(
  towers: Seat["towers"],
): { column: number; row: number } | undefined {
  const [left, right] = towers;
  if (!left || !right) return undefined;

  return {
    column: (left.column + right.column + right.columns) / 2,
    row: left.row + left.rows / 2,
  };
}

/**
 * The ground of the small picture, drawn as the board's own page draws it:
 * a faint line a square, and on each field what the game paints there, the
 * H between the towers and a line down the middle with arrowheads
 * towards the other side. Beside a narrower board lies the teammate's side,
 * dimmed, so every board fills the same picture.
 */
function smallGround(
  seat: Seat,
  cell: number,
  { columns, shift, line }: Small,
): string {
  const width = columns * cell;
  const height = seat.rows * cell;
  const parts = [`<rect width="${width}" height="${height}" fill="${VOID}"/>`];
  const lay = (area: Area, ground: string, tone: string) => {
    const x = area.column * cell;
    const y = area.row * cell;
    const w = area.columns * cell;
    const h = area.rows * cell;
    parts.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ground}"/>`,
    );

    // A line at the near edge of every square, and one that closes the last.
    for (let column = 0; column <= area.columns; column++) {
      parts.push(
        `<rect x="${Math.min(x + column * cell, x + w - line)}" y="${y}" width="${line}" height="${h}" fill="${tone}"/>`,
      );
    }
    for (let row = 0; row <= area.rows; row++) {
      parts.push(
        `<rect x="${x}" y="${Math.min(y + row * cell, y + h - line)}" width="${w}" height="${line}" fill="${tone}"/>`,
      );
    }
  };

  const grounds: [Area, Side][] = [
    [seat.enemy, "enemy"],
    ...seat.flanks.map((flank): [Area, Side] => [flank, "yours"]),
    [seat.field, "yours"],
    ...seat.enemyFlanks.map((flank): [Area, Side] => [flank, "enemy"]),
  ];
  for (const [area, side] of grounds) {
    lay(
      { ...area, column: area.column + shift },
      TONES[side].ground,
      TONES[side].line,
    );
  }

  const fields: [Area, Seat["towers"], Side][] = [
    [seat.enemy, seat.enemyTowers, "enemy"],
    [seat.field, seat.towers, "yours"],
  ];
  const after = shift + seat.columns;
  for (const [field, towers, side] of fields) {
    const { ground, line: tone } = BESIDE[side];
    if (shift > 0) lay({ ...field, column: 0, columns: shift }, ground, tone);
    if (after < columns) {
      lay({ ...field, column: after, columns: columns - after }, ground, tone);
    }

    const pad = padOf(towers);
    if (!pad) continue;

    const mark = MARKS[side];
    const x = (shift + pad.column) * cell;
    // Towards the other side: up the board for the player, down it for the enemy.
    const up = side === "yours";
    const arrows = (up ? pad.row - PAD - 5.5 : pad.row + PAD + 2) * cell;
    parts.push(
      `<line x1="${x}" y1="${field.row * cell}" x2="${x}" y2="${(field.row + field.rows) * cell}" stroke="${mark}" stroke-width="${line}" stroke-dasharray="${3 * line} ${2 * line}"/>`,
      `<g transform="translate(${x - 1.5 * cell} ${arrows}) scale(${cell / 10})${up ? "" : " rotate(180 15 17.5)"}" fill="none" stroke="${mark}" stroke-width="3"><polyline points="3,15 15,3 27,15"/><polyline points="3,32 15,20 27,32"/></g>`,
    );
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${parts.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

type ChevronProps = { size: number; color: string; turn?: number };

/** The arrowhead the board has beside a field's name. It points down unless turned. */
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

type BoardProps = {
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

function Board({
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
  const width = (small?.columns ?? seat.columns) * cell;
  const height = shown.count * cell;
  const between = seat.enemy.row + seat.enemy.rows;
  const gap = seat.field.row - between;
  const lettering = Math.min(gap * cell * 0.6, 12 * line);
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
    top: between * cell,
    width,
    height: gap * cell,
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
        (["enemy", "yours"] as const).map((side) => {
          const pad = padOf(side === "yours" ? seat.towers : seat.enemyTowers);

          return (
            pad && (
              <div
                key={side}
                style={{
                  ...at({
                    column: pad.column - PAD,
                    row: pad.row - PAD,
                    columns: PAD * 2,
                    rows: PAD * 2,
                  }),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: MARKS[side],
                  fontFamily: DISPLAY,
                  fontSize: cell * 3.5,
                  lineHeight: 1,
                }}
              >
                H
              </div>
            )
          );
        })}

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
              color: "#ffa2a2",
              opacity: 0.85,
              marginRight: 24,
            }}
          >
            <Chevron size={lettering} color="#ffa2a2" turn={180} />
            <div style={{ display: "flex", marginLeft: 4 }}>ENEMY FIELD</div>
          </div>
          <div style={{ ...name, color: ICE, opacity: 0.85 }}>
            <Chevron size={lettering} color={ICE} />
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
              position: "absolute",
              left: shift + (area.column - 1.5) * cell,
              top: (area.row - shown.from - 1.5) * cell,
              width: (area.columns + 3) * cell,
              height: (area.rows + 3) * cell,
              borderRadius: "50%",
              backgroundImage: `radial-gradient(closest-side, ${TONES[side].glow}, transparent)`,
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
            border: "2px solid #ffffff",
            backgroundImage: PLATE,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={face}
            width={(area.columns * cell - 4) * ZOOM}
            height={(area.rows * cell - 4) * ZOOM}
            alt=""
            style={{
              position: "absolute",
              left: ((area.columns * cell - 4) * (1 - ZOOM)) / 2,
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
                  backgroundImage: `linear-gradient(to bottom, ${TONES[side].wall[0]}, ${TONES[side].wall[1]})`,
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
              border: `2px solid ${TONES[side].builtEdge}`,
              backgroundColor: TONES[side].fill,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={face}
              width={area.columns * cell - 4}
              height={area.rows * cell - 4}
              alt=""
            />
            <div style={{ ...fill, backgroundColor: TONES[side].wash }} />
          </div>
        ),
      )}

      {placed.map(({ squad, area, side, face }, index) => {
        const w = area.columns * cell;
        const h = area.rows * cell;
        const short = Math.min(w, h);
        const level = squad.level ?? 1;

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
                backgroundColor: TONES[side].border,
              }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  width: w - 2 * line,
                  height: h - 2 * line,
                  backgroundColor: face ? "#10131c" : TONES[side].fill,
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
                  <div style={{ ...fill, backgroundColor: TONES[side].wash }} />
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

/** A unit one side has on the board, and how many squads of it. */
type Entry = { unit: BoardUnit; count: number; face: string };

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
function Roster({ entries, side, size, gap, across, rows }: RosterProps) {
  const room = across * rows;
  const shown = entries.length > room ? entries.slice(0, room - 1) : entries;
  const more = entries.length - shown.length;
  const tile: CSSProperties = {
    display: "flex",
    position: "relative",
    width: size,
    height: size,
    border: `1px solid ${TONES[side].border}`,
    backgroundColor: "#10131c",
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
              backgroundColor: TONES[side].wash,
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
            color: TONES[side].text,
          }}
        >
          {`+${more}`}
        </div>
      )}
    </div>
  );
}

/** How many rows a roster of that many units takes. */
function rowsFor(entries: Entry[], across: number): number {
  return Math.ceil(entries.length / across);
}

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
        GUIDEBELLUM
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
        letterSpacing: "0.1em",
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
 * What the board of a layout is drawn from: its squads, its buildings and
 * the towers, each with its picture. `emptyEnemy` leaves the enemy's
 * buildings out, for a board whose author set nothing on that side. The two
 * towers every board has stay.
 */
async function boardOf(
  layout: Preview["layout"],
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
    (["yours", "enemy"] as const).flatMap((side) =>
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

/** How many squares across the small picture is: as many as the widest board. */
const ACROSS = 72;

/**
 * The small picture of a board, which a strategy has in a list. The list
 * tilts it and looks at every board from the same place, so each picture is
 * the same number of squares across and fills its size to the edge. A
 * narrower board has its teammate's side beside it, dimmed, on the side the
 * teammate is on.
 *
 * The ground is the one the board's own page has, with a line a square and
 * the game's marks.
 *
 * An enemy side the author left as the board starts it is drawn empty,
 * without its wall and its cannon: the strategy says nothing of the enemy.
 */
export async function thumbnail({ layout }: Preview): Promise<ReactElement> {
  const seat = layout.at;
  const board = await boardOf(layout, isEnemyUntouched(layout));
  const columns = Math.max(ACROSS, seat.columns);
  const cell = Math.min(
    Math.floor(THUMB.width / columns),
    Math.floor(THUMB.height / seat.rows),
  );
  const small = {
    columns,
    shift: seat.ally?.side === "left" ? columns - seat.columns : 0,
    // The list shows a square six pixels wide, and its lines one.
    line: Math.max(1, Math.floor(cell / 6)),
  };

  return (
    <div
      style={{
        display: "flex",
        width: THUMB.width,
        height: THUMB.height,
        backgroundColor: VOID,
      }}
    >
      <Board {...board} cell={cell} fine={false} levels={false} small={small} />
    </div>
  );
}

/**
 * The picture of a shared board.
 *
 * A board with squads on both halves is drawn whole, on the right, with the
 * site's name, the board's and each side's units on the left. One with every
 * squad on one half is drawn as that half alone, nearly twice as large, with
 * every line of the grid and the squads' levels, under one row that has the
 * names and the units.
 */
export async function drawn({ layout }: Preview): Promise<ReactElement> {
  const { on, at: seat } = layout;
  const board = await boardOf(layout);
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
  const sides = (["yours", "enemy"] as const).filter(
    (side) => rosters[side].length > 0,
  );

  // Which half every squad is on, if there is one.
  const between = seat.enemy.row + seat.enemy.rows;
  const half = placed.every(({ area }) => area.row >= seat.field.row)
    ? { from: seat.field.row, count: seat.field.rows }
    : placed.every(({ area }) => area.row + area.rows <= between)
      ? { from: seat.enemy.row, count: seat.enemy.rows }
      : undefined;

  let body: ReactElement;

  if (half) {
    const head = 78;
    const cell = Math.min(
      Math.floor((WIDTH - 48) / seat.columns),
      Math.floor((HEIGHT - 26 - head - 18 - 24) / half.count),
    );
    // The units have what the row has left between the site's name and the
    // board's, less the room kept clear on each side of them.
    const title = `${on.name.toUpperCase()} BOARD`;
    const bar = barOf(
      roomBeside(displayWidth(title, 24)),
      sides.map((side) => rosters[side].length),
    );

    body = (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: WIDTH,
          height: HEIGHT,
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
          <Brand icon={icon} size={52} />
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
              <Label color="#ffffff" size={24}>
                {title}
              </Label>
            </div>
          </div>
        </div>
        <div style={{ ...FRAME, marginTop: 18 }}>
          <Board {...board} cell={cell} rows={half} fine levels />
        </div>
      </div>
    );
  } else {
    const cell = 9;
    const width = seat.columns * cell;
    const column = Math.min(520, WIDTH - width - 56 - 36 - 40);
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
          width: WIDTH,
          height: HEIGHT,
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
              {`${on.name} Board`}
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
                <Label color={TONES[side].text} size={18}>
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
            guidebellum.com
          </div>
        </div>
        <div style={FRAME}>
          <Board {...board} cell={cell} fine={false} levels={false} />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: WIDTH,
        height: HEIGHT,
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
          width: WIDTH,
          height: 4,
          backgroundColor: "#88b0ec",
        }}
      />
      {body}
    </div>
  );
}
