import { ARROWS, marksOf, SIDE_LOOK } from "@/components/board/board-look";
import { groundsOf } from "@/lib/board/placement";
import type { Area, Seat } from "@/lib/board/types";
import { VOID } from "@/lib/site/site";

/** The rows of a board that are drawn. */
export type Rows = { from: number; count: number };

/** The lines a picture with no marks has every five squares. */
const BRIGHT = {
  yours: "rgba(136,176,236,0.4)",
  enemy: "rgba(248,113,113,0.3)",
} as const;

/**
 * A drawing as an address that holds it, `top` pixels down from where it
 * starts.
 */
function drawing(
  parts: string[],
  { width, height, top = 0 }: { width: number; height: number; top?: number },
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 ${top} ${width} ${height}">${parts.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/**
 * The ground of a seat with its grid, as one drawing of the rows asked for.
 * `fine` has a line for every square, and without it there is one every
 * five, which is what stays readable when a square is a few pixels.
 */
export function groundOf(
  seat: Seat,
  cell: number,
  fine: boolean,
  rows: Rows,
): string {
  const width = seat.columns * cell;
  const height = seat.rows * cell;
  const parts = [`<rect width="${width}" height="${height}" fill="${VOID}"/>`];

  for (const { area, side } of groundsOf(seat)) {
    const { fill, line } = SIDE_LOOK[side].ground.picture;
    const x = area.column * cell;
    const y = area.row * cell;
    const w = area.columns * cell;
    const h = area.rows * cell;
    parts.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`,
    );

    for (let column = 0; column <= area.columns; column++) {
      const bright = column % 5 === 0;
      if (!bright && !fine) continue;
      parts.push(
        `<rect x="${x + column * cell}" y="${y}" width="1" height="${h}" fill="${bright ? BRIGHT[side] : line}"/>`,
      );
    }
    for (let row = 0; row <= area.rows; row++) {
      const bright = row % 5 === 0;
      if (!bright && !fine) continue;
      parts.push(
        `<rect x="${x}" y="${y + row * cell}" width="${w}" height="1" fill="${bright ? BRIGHT[side] : line}"/>`,
      );
    }
  }

  return drawing(parts, {
    width,
    height: rows.count * cell,
    top: rows.from * cell,
  });
}

/**
 * What the small picture draws its own way. Every one is `columns` squares
 * across, as the widest board is, with the board `shift` squares in from the
 * left. It is shown smaller than it is drawn, so its lines are `line` pixels
 * thick.
 */
export type Small = { columns: number; shift: number; line: number };

/**
 * The teammate's side, which lies beside a board narrower than the small
 * picture: ground and lines at about half the strength of the board's own.
 */
const BESIDE = {
  yours: { ground: "rgba(23,32,58,0.32)", line: "rgba(77,92,128,0.2)" },
  enemy: { ground: "rgba(251,44,54,0.045)", line: "rgba(248,113,113,0.07)" },
} as const;

/**
 * The ground of the small picture, drawn as the board's own page draws it:
 * a faint line a square, and on each field what the game paints there, the
 * H between the towers and a line down the middle with arrowheads
 * towards the other side. Beside a narrower board lies the teammate's side,
 * dimmed, so every board fills the same picture.
 */
export function smallGround(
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

  for (const { area, side } of groundsOf(seat)) {
    const { fill, line: tone } = SIDE_LOOK[side].ground.picture;
    lay({ ...area, column: area.column + shift }, fill, tone);
  }

  const fields = [
    { field: seat.enemy, side: "enemy" },
    { field: seat.field, side: "yours" },
  ] as const;
  const after = shift + seat.columns;
  for (const { field, side } of fields) {
    const { ground, line: tone } = BESIDE[side];
    if (shift > 0) lay({ ...field, column: 0, columns: shift }, ground, tone);
    if (after < columns) {
      lay({ ...field, column: after, columns: columns - after }, ground, tone);
    }
  }

  for (const { side, line: middle, arrows, down } of marksOf(seat)) {
    const mark = SIDE_LOOK[side].mark.picture;
    const x = (shift + middle.column) * cell;
    const turn = down
      ? ` rotate(180 ${ARROWS.width / 2} ${ARROWS.height / 2})`
      : "";
    parts.push(
      `<line x1="${x}" y1="${middle.row * cell}" x2="${x}" y2="${(middle.row + middle.rows) * cell}" stroke="${mark}" stroke-width="${line}" stroke-dasharray="${3 * line} ${2 * line}"/>`,
      `<g transform="translate(${(shift + arrows.column) * cell} ${arrows.row * cell}) scale(${(arrows.columns * cell) / ARROWS.width})${turn}" fill="none" stroke="${mark}" stroke-width="${ARROWS.stroke}">${ARROWS.lines.map((points) => `<polyline points="${points}"/>`).join("")}</g>`,
    );
  }

  return drawing(parts, { width, height });
}
