/** What the table needs of a lineup: the units it deploys, in its own order. */
type Deployed = { squads: { unit: string }[] };

/** The starting lineups, laid out to pick from. See `lineupTable`. */
export type LineupTable<L> = {
  /** The unit each column is for. */
  columns: string[];
  /** A row for each unit a lineup opens with, and what it has in each column. */
  rows: { unit: string; cells: (L | null)[] }[];
  /** The lineups with no place in the table. */
  rest: L[];
};

/**
 * The starting lineups as a table to pick from. A lineup is a few squads of
 * one unit and a few of another, so they are laid out by the two: a row for
 * each unit a lineup opens with, and a column for each unit that goes with
 * one. Finding a lineup is then finding its row and looking along it, and a
 * unit is in the same column of every row. A pair the game does not have
 * leaves its place empty.
 *
 * `order` is the units in the game's own order, which the rows and the
 * columns keep. A unit it does not name comes after those it does.
 *
 * A lineup that is not of two units, or whose pair another already has, has
 * no place in the table and comes back in `rest`, so none is left out.
 */
export function lineupTable<L extends Deployed>(
  lineups: L[],
  order: string[],
): LineupTable<L> {
  const place = (unit: string) => {
    const at = order.indexOf(unit);
    return at < 0 ? order.length : at;
  };
  const inOrder = (units: string[]) =>
    [...new Set(units)].sort((a, b) => place(a) - place(b));

  const pairs = lineups.filter(({ squads }) => squads.length === 2);
  const columns = inOrder(pairs.map(({ squads }) => squads[1].unit));
  const placed = new Set<L>();
  const rows = inOrder(pairs.map(({ squads }) => squads[0].unit)).map(
    (unit) => ({
      unit,
      cells: columns.map((second) => {
        const lineup = pairs.find(
          ({ squads }) => squads[0].unit === unit && squads[1].unit === second,
        );
        if (lineup) placed.add(lineup);

        return lineup ?? null;
      }),
    }),
  );

  return { columns, rows, rest: lineups.filter((one) => !placed.has(one)) };
}
