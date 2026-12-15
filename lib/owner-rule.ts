import { isRecentSignIn } from "./account-rules.ts";

/**
 * Whether a player is the site's owner: the one whose confirmed email is the
 * one the owner's setting names, whatever the capitals and the spaces the
 * setting came with. A setting that is missing or empty names nobody.
 */
export function isOwner(
  user: { email: string; emailVerified: boolean } | null | undefined,
  ownerEmail: string | undefined,
): boolean {
  const named = ownerEmail?.trim().toLowerCase();
  if (!user || !named || !user.emailVerified) return false;

  return user.email.toLowerCase() === named;
}

/**
 * Whether a sign-in is a day old at most. What the owner deletes for good
 * asks for that, as changing the ways in to an account does.
 */
export function isFresh(sessionCreatedAt: Date, now: Date): boolean {
  return isRecentSignIn(sessionCreatedAt, now.getTime());
}
