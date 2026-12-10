"use server";

import { updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { HINT_COOKIE, isPlaceholderEmail } from "@/lib/account-rules";
import { strategyTag } from "@/lib/cache-tags";
import { auth } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { accountDeleted, sendEmail } from "@/lib/server/email";
import { currentUser } from "@/lib/server/session";
import { removeUser } from "@/lib/server/users";

/**
 * Deletes the account of whoever asks, with its strategies and its votes,
 * once they have typed their username. They are signed out after.
 */
export async function deleteAccount(
  confirmation: string,
): Promise<{ error: string } | void> {
  const user = await currentUser();
  if (!user) return { error: "You are signed out. Sign in and try again." };

  const name = user.displayUsername ?? user.username;
  if (!name || confirmation.trim() !== name) {
    return { error: "That is not your username." };
  }

  const removed = await removeUser(db, user.id);

  // Every kept page that showed the account, a vote or a strategy of its.
  const stale = removed
    ? [...removed.strategyIds, ...removed.repairedIds, ...removed.copyIds]
    : [];
  for (const id of new Set(stale)) updateTag(strategyTag(id));

  // The sessions went with the account. This takes their cookies away too.
  try {
    await auth().api.signOut({ headers: await headers() });
  } catch {
    // The cookies lead nowhere now, and the next page drops them.
  }
  (await cookies()).delete(HINT_COOKIE);

  // An account from Steam has no address to write to.
  if (!isPlaceholderEmail(user.email)) {
    after(() => sendEmail({ to: user.email, ...accountDeleted() }));
  }
}
