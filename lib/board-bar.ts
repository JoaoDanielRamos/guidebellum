/**
 * The arithmetic of the row above a board that the share picture draws
 * large: the site's name, then each side's units, then the board's name.
 * The drawing cannot measure its own text, so the widths here are the most
 * a line can take, read off the two typefaces.
 */

/**
 * The row in pixels: how wide it is, how wide the site's mark and name are
 * at the size it draws them, and the room kept clear before the units and
 * after them.
 */
export const ROW = { wide: 1152, brand: 402, before: 24, after: 13 };

/** The room the units have, beside a board's name that takes so many pixels. */
export function roomBeside(named: number): number {
  return ROW.wide - ROW.brand - ROW.before - ROW.after - named;
}

/** How many pixels are between two portraits in that row. */
export const TILE_GAP = 5;

/** A portrait's side where a few units have the row to themselves, and where there are more. */
const LARGE = 46;
const SMALL = 36;

/**
 * How wide a capital or a digit of the display type is at most, as a share
 * of its size, and the two capitals that are wider.
 */
const DISPLAY_LETTER = 0.82;
const WIDER: Record<string, number> = { M: 1.01, W: 1.16 };
/** What the picture puts between two letters of the display type. */
const DISPLAY_SPACING = 0.1;
/** How wide a digit or a small letter of the text type is at most. */
const TEXT_LETTER = 0.45;

/** The most pixels a line of capitals and digits takes in the display type. */
export function displayWidth(text: string, size: number): number {
  let letters = 0;
  for (const letter of text) {
    letters += (WIDER[letter] ?? DISPLAY_LETTER) + DISPLAY_SPACING;
  }

  return letters * size;
}

/** The most pixels a line takes in the text type. */
export function textWidth(text: string, size: number): number {
  return text.length * TEXT_LETTER * size;
}

/**
 * How each side's units are set out in `room` pixels, given how many kinds
 * of unit each side has. One side alone is drawn large while its units fit
 * on a row, then small, then on two rows of near the same length. Two sides
 * have a small row each. `across` is how many portraits a row of each side
 * takes: a side with more than its rows take leaves the rest out.
 */
export function barOf(
  room: number,
  kinds: number[],
): { size: number; rows: number; across: number[] } {
  const fits = (size: number) =>
    Math.floor((room + TILE_GAP) / (size + TILE_GAP));
  const [alone] = kinds;

  if (kinds.length === 1 && alone <= fits(LARGE)) {
    return { size: LARGE, rows: 1, across: [alone] };
  }

  const most = Math.max(1, fits(SMALL));

  if (kinds.length === 1 && alone > most) {
    return {
      size: SMALL,
      rows: 2,
      across: [Math.min(most, Math.ceil(alone / 2))],
    };
  }

  return {
    size: SMALL,
    rows: 1,
    across: kinds.map((count) => Math.min(most, count)),
  };
}
