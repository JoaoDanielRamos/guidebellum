import "server-only";

/**
 * A line for the log when the database let the site down. A failed query's
 * own message repeats what it was sent with, which is the player's words and
 * ids, so the line holds the error's code and nothing else.
 */
export function failed(what: string, error: unknown) {
  const codeOf = (thrown: unknown) =>
    typeof thrown === "object" &&
    thrown !== null &&
    "code" in thrown &&
    typeof thrown.code === "string" &&
    /^[A-Za-z0-9_]{1,40}$/.test(thrown.code)
      ? thrown.code
      : undefined;
  const code =
    codeOf(error) ?? codeOf(error instanceof Error ? error.cause : undefined);

  console.error(`${what} failed, with the code ${code ?? "unknown"}.`);
}
