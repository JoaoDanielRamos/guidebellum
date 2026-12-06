function squadsOf(count: number): string {
  return count === 1 ? "1 squad" : `${count} squads`;
}

/** How many squads face how many, or how many there are when one army has none. */
export function tally(yours: number, enemy: number): string {
  const [more, fewer] = yours > 0 ? [yours, enemy] : [enemy, yours];

  return `${squadsOf(more)}${fewer > 0 ? ` against ${fewer}` : ""}`;
}

/**
 * What a shared board is called where its link is pasted: the board and the
 * count of its squads.
 *
 *   1v1 Board: 22 squads against 16
 *   2v2 Compact Board: 21 squads
 */
export function headline(board: string, yours: number, enemy: number): string {
  return `${board} Board: ${tally(yours, enemy)}`;
}

/** The line under that name. It says what opening the link is good for. */
export const INVITATION =
  "Open it to move the squads, change tech and see every range.";
