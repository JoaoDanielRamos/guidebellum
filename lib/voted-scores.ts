/**
 * The scores a visitor's own votes ended on, kept in the browser for a
 * while. A list of scores from the site can be some minutes old, and
 * without these a page loaded again would show the visitor's vote beside
 * the score from before it.
 */

const KEY = "gb_voted_scores";

/**
 * How old an answer about scores can be: the minute the host keeps it, and
 * the five more in which it may still hand it out while it asks again.
 */
const LIFE = 6 * 60 * 1000;

type Kept = Record<string, { score: number; at: number }>;

function read(now: number): Kept {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    if (typeof stored !== "object" || stored === null) return {};

    const kept: Kept = {};
    for (const [id, entry] of Object.entries(stored)) {
      const { score, at } = (entry ?? {}) as { score?: unknown; at?: unknown };
      if (typeof score !== "number" || typeof at !== "number") continue;
      if (now - at < LIFE) kept[id] = { score, at };
    }
    return kept;
  } catch {
    // A browser can refuse to keep anything. The site's scores stand then.
    return {};
  }
}

/** Keeps the score a strategy has after the visitor's vote on it. */
export function keepScore(id: string, score: number): void {
  const now = Date.now();

  try {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...read(now), [id]: { score, at: now } }),
    );
  } catch {
    // As above.
  }
}

/** The scores kept, by strategy, less the ones the site has caught up on. */
export function keptScores(): Record<string, number> {
  return Object.fromEntries(
    Object.entries(read(Date.now())).map(([id, { score }]) => [id, score]),
  );
}
