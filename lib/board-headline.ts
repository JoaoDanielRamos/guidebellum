/**
 * What a shared board is called where its link is pasted, and in its
 * picture: the board it is on.
 *
 *   1v1 Board
 *   2v2 Compact Board
 */
export function headline(board: string): string {
  return `${board} Board`;
}

function squadsOf(count: number): string {
  return count === 1 ? "1 squad" : `${count} squads`;
}

/** How many squads face how many, or how many there are when one army has none. */
function tally(yours: number, enemy: number): string {
  const [more, fewer] = yours > 0 ? [yours, enemy] : [enemy, yours];

  return `${squadsOf(more)}${fewer > 0 ? ` against ${fewer}` : ""}`;
}

/**
 * A shared board in words, for whoever cannot see its picture: its name and
 * the count of its squads, which the picture leaves to the eye.
 *
 *   1v1 Board: 22 squads against 16
 *   2v2 Compact Board: 21 squads
 */
export function described(board: string, yours: number, enemy: number): string {
  return `${headline(board)}: ${tally(yours, enemy)}`;
}

/** The line under that name. It says what opening the link is good for. */
export const INVITATION =
  "Open it to move the squads, change tech and see every range.";
