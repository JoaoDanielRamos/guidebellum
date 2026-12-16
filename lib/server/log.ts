import "server-only";

/** The code of an error, its own or that of what caused it. */
export function errorCode(error: unknown): unknown {
  const thrown = error as
    { code?: unknown; cause?: { code?: unknown } } | null | undefined;

  return thrown?.code ?? thrown?.cause?.code;
}

/**
 * A line for the log when the database let the site down. A failed query's
 * own message repeats what it was sent with, which is the player's words and
 * ids, so the line holds the error's code and nothing else.
 */
export function failed(what: string, error: unknown) {
  const code = String(errorCode(error) ?? "");
  const known = /^[A-Za-z0-9_]{1,40}$/.test(code);

  console.error(`${what} failed, with the code ${known ? code : "unknown"}.`);
}
