/**
 * How long the host's network hands an answer on before it asks again: a
 * minute, and then the old one for a while longer as a new one is fetched.
 * What is answered this way is the same for everyone, so one answer serves
 * every visitor.
 */
export const KEPT = "public, s-maxage=60, stale-while-revalidate=300";

/** For an answer that says something went wrong: it is asked for again. */
export const NOT_KEPT = "no-store";
