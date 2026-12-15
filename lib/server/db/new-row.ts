import type { Database } from "./index.ts";

/** The database, or one transaction on it. */
export type Handle = Pick<Database, "execute">;

/** How often an id is drawn again before the source of ids is given up on. */
const ID_TRIES = 5;

/**
 * Stores something new under an id of its own and answers with the id. One
 * that is taken, once in a very long while, is drawn again: `insert` answers
 * with the rows it made, which are none then.
 */
export async function withNewId(
  makeId: () => string,
  insert: (id: string) => Promise<{ length: number }>,
): Promise<string> {
  for (let tries = 0; tries < ID_TRIES; tries += 1) {
    const id = makeId();
    if ((await insert(id)).length > 0) return id;
  }

  throw new Error("No free id for a new row.");
}
