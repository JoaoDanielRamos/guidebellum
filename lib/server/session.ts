import "server-only";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "./auth.ts";
import { db } from "./db/index.ts";
import { accounts } from "./db/schema.ts";

/** The signed-in player, as the site's own code sees them. */
export type SessionUser = {
  id: string;
  /** In lowercase. Empty until the player picks one. */
  username: string | null;
  /** As the player typed it. */
  displayUsername: string | null;
  /** The player's own. It goes to no page but theirs. */
  email: string;
  emailVerified: boolean;
  /** Whether the account has the Verified badge. */
  verified: boolean;
  hasSteam: boolean;
  /** When the account was made. */
  joinedAt: Date;
  /** When this sign-in was made. */
  sessionCreatedAt: Date;
};

/**
 * Who is asking, or nobody. It reads the request, so it cannot be
 * prerendered. It asks the database every time and never trusts the copy of
 * the session kept in a cookie, so a session that was ended elsewhere, by a
 * password reset say, stops working here at once.
 */
export async function currentUser(): Promise<SessionUser | null> {
  const found = await auth().api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  if (!found) return null;

  const { user, session } = found;
  const steam = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "steam")))
    .limit(1);

  return {
    id: user.id,
    username: user.username ?? null,
    displayUsername: user.displayUsername ?? null,
    email: user.email,
    emailVerified: user.emailVerified,
    verified: user.verifiedAt != null,
    hasSteam: steam.length > 0,
    joinedAt: user.createdAt,
    sessionCreatedAt: session.createdAt,
  };
}
