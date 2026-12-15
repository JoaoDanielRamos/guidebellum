import "server-only";

import { eq } from "drizzle-orm";

import {
  isService,
  SERVICE_NAMES,
  SERVICES,
  type Service,
} from "../accounts/rules.ts";
import { db } from "./db/index.ts";
import { accounts } from "./db/schema.ts";

/**
 * What the sign-in library calls a password among the ways in to an account.
 */
const PASSWORD = "credential";

/** The ways in to a player's account, as the sign-in library keeps them. */
export function waysIn(userId: string) {
  return db
    .select({ id: accounts.id, providerId: accounts.providerId })
    .from(accounts)
    .where(eq(accounts.userId, userId));
}

/** A way in to an account, in words for the site's owner. */
export function wayInWords(way: string): string {
  if (way === PASSWORD) return "a password";

  return isService(way) ? SERVICE_NAMES[way] : way;
}

/** Each way an account could be signed in to, and whether it has it. */
export function waysHeld(
  held: { providerId: string }[],
): Record<Service | "password", boolean> {
  const has = (provider: string) =>
    held.some(({ providerId }) => providerId === provider);
  const services = SERVICES.map((service) => [service, has(service)]);

  return { password: has(PASSWORD), ...Object.fromEntries(services) };
}
