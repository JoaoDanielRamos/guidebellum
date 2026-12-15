import "server-only";

import { notFound } from "next/navigation";

import { isOwner } from "../accounts/owner-rule.ts";
import { isRecentSignIn } from "../accounts/rules.ts";
import { db } from "./db/index.ts";
import { adminLog } from "./db/schema.ts";
import { currentUser, type SessionUser } from "./session.ts";

/** What the site's owner can do on the Admin page, as the log names it. */
export type AdminAction =
  | "verify"
  | "unverify"
  | "hide"
  | "show"
  | "delete_strategy"
  | "delete_user"
  | "reply"
  | "delete_message"
  | "refresh";

/**
 * Where the site's owner is written to, if the host's setting names anyone.
 * The setting is read here and goes no further: not into a page, an answer or
 * the log.
 */
export function ownerEmail(): string | undefined {
  return process.env.OWNER_EMAIL?.trim() || undefined;
}

/** Whether it is the site's owner asking. */
export async function isOwnerAsking(): Promise<boolean> {
  return isOwner(await currentUser(), ownerEmail());
}

/**
 * The site's owner, when it is the owner asking. For anyone else it ends
 * the request as a page that is not there does, so nothing tells a visitor
 * that there is something here. The Admin page and every one of its actions
 * start with it. `fresh` also wants a sign-in from the last day, for what
 * is deleted for good.
 */
export async function requireOwner({
  fresh = false,
}: { fresh?: boolean } = {}): Promise<SessionUser> {
  const user = await currentUser();

  if (!user || !isOwner(user, ownerEmail())) notFound();
  if (fresh && !isRecentSignIn(user.sessionCreatedAt)) notFound();

  return user;
}

/** Writes down what the owner did, and to whom or what. */
export async function logAdmin(
  action: AdminAction,
  target: string,
): Promise<void> {
  await db.insert(adminLog).values({ action, target });
}
