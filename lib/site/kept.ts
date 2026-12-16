/** For how many seconds the host's network hands an answer on as it is. */
const FRESH = 60;

/** And for how many more it may hand on the old one as a new one is fetched. */
const STALE = 300;

/** How old an answer can be when it reaches a visitor, in seconds. */
export const KEPT_FOR = FRESH + STALE;

/**
 * Has the host's network hand an answer on before it asks again. What is
 * answered this way is the same for everyone, so one answer serves every
 * visitor.
 */
export const KEPT = `public, s-maxage=${FRESH}, stale-while-revalidate=${STALE}`;

/** For an answer that says something went wrong: it is asked for again. */
export const NOT_KEPT = "no-store";
