/**
 * Every setting the site reads from its environment. They are set in
 * `.env.local` for local work and in the host for each environment; only
 * `TEST_DATABASE_URL` is for the database tests alone.
 */
export const ENV_NAMES = [
  "POSTGRES_URL",
  "POSTGRES_URL_NON_POOLING",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "DISCORD_CLIENT_ID",
  "DISCORD_CLIENT_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "OWNER_EMAIL",
  "TEST_DATABASE_URL",
] as const;

export type EnvName = (typeof ENV_NAMES)[number];

/** The names that `source` leaves out, or leaves empty. */
export function missingEnv(
  names: readonly string[],
  source: Record<string, string | undefined>,
): string[] {
  return names.filter((name) => !source[name]?.trim());
}
