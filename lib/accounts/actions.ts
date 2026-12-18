"use server";

import { isPasswordCompromised } from "better-auth/plugins/haveibeenpwned";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import {
  HINT_COOKIE,
  isRecentSignIn,
  isService,
  NOT_RECENT,
  PASSWORD_LEAKED,
  passwordsProblem,
  SERVICE_NAMES,
  USERNAME_SAME,
  USERNAME_TAKEN,
  USERNAME_VERIFIED,
  usernameHeld,
  usernameProblem,
  type Service,
} from "@/lib/accounts/rules";
import {
  readSocials,
  type NetworkId,
  type Socials,
} from "@/lib/accounts/socials";
import { auth } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { accountDeleted, sendEmail } from "@/lib/server/email";
import { mayAct } from "@/lib/server/limits";
import { isOwnerAsking } from "@/lib/server/owner";
import { currentUser } from "@/lib/server/session";
import {
  claimUsername,
  removeUser,
  renameUser,
  setSocials,
  staleAfter,
} from "@/lib/server/users";
import { waysIn } from "@/lib/server/ways-in";
import { FAILED, SIGNED_OUT, type Refused } from "@/lib/site/refused";
import { refreshStrategyPages } from "@/lib/strategies/cache-tags";

/**
 * Deletes the account of whoever asks, with its strategies and its votes,
 * once they have typed their username. They are signed out after.
 */
export async function deleteAccount(
  confirmation: string,
): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };
  // A sign-in left open long ago, on a shared machine or in a copied cookie,
  // is not enough to end the account.
  if (!isRecentSignIn(user.sessionCreatedAt)) return { error: NOT_RECENT };

  const name = user.displayUsername ?? user.username;
  if (
    !name ||
    typeof confirmation !== "string" ||
    confirmation.trim() !== name
  ) {
    return { error: "That is not your username." };
  }

  const removed = await removeUser(db, user.id);

  if (removed) refreshStrategyPages(staleAfter(removed));

  // The sessions went with the account. This takes their cookies away too.
  try {
    await auth().api.signOut({ headers: await headers() });
  } catch {
    // The cookies lead nowhere now, and the next page drops them.
  }
  (await cookies()).delete(HINT_COOKIE);

  after(() => sendEmail({ to: user.email, ...accountDeleted() }));
}

/**
 * Gives whoever asks the username they picked. It works once, for a player
 * who came in through a service and has none yet.
 */
export async function setUsername(name: string): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };
  if (user.username) return { error: "You already have a username." };
  if (typeof name !== "string") return { error: FAILED };

  const problem = usernameProblem(name);
  if (problem) return { error: problem };

  const outcome = await claimUsername(db, user.id, name);
  if (outcome === "taken") return { error: USERNAME_TAKEN };
  if (outcome === "named") return { error: "You already have a username." };

  // The copy of the session kept in a cookie has no username yet. Asking the
  // database again writes a new one.
  await currentUser();
}

/**
 * Gives whoever asks another username in place of the one they have. A
 * name stays for 15 days from when it was picked, and a verified one until
 * the badge goes.
 */
export async function changeUsername(name: string): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };
  if (typeof name !== "string") return { error: FAILED };

  const problem = usernameProblem(name);
  if (problem) return { error: problem };

  const outcome = await renameUser(db, user.id, name);
  if ("refused" in outcome) {
    switch (outcome.refused) {
      case "taken":
        return { error: USERNAME_TAKEN };
      case "same":
        return { error: USERNAME_SAME };
      case "verified":
        return { error: USERNAME_VERIFIED };
      case "held":
        return { error: usernameHeld(new Date(outcome.until)) };
      default:
        return { error: FAILED };
    }
  }

  // Every kept page that names the player.
  refreshStrategyPages(outcome.renamed.strategyIds);

  // The copy of the session kept in a cookie has the old name. Asking the
  // database again writes a new one.
  await currentUser();
}

/**
 * Keeps the handles a player gave for their socials, each checked against
 * its network's rules. The handles come back as they are kept, so a pasted
 * address shows as the handle it held.
 */
export async function saveSocials(
  sent: unknown,
): Promise<Refused<NetworkId> | { saved: Socials }> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };

  const read = readSocials(sent);
  if ("problem" in read) return { error: read.problem, field: read.field };
  if (!(await mayAct(db, "socials", user.id))) {
    return { error: "That's a lot of saving. Try again in an hour." };
  }

  // Every kept page that shows them, when they changed.
  const stale = await setSocials(db, user.id, read.socials);
  if (stale) refreshStrategyPages(stale);

  return { saved: read.socials };
}

/**
 * Gives an account that is signed in to through a service a password as
 * well, so that its email becomes a way in. The password is typed twice.
 */
export async function addPassword(
  password: string,
  confirm: string,
): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };
  if (typeof password !== "string" || typeof confirm !== "string") {
    return { error: FAILED };
  }

  if (user.ways.password) {
    return { error: "This account already has a password." };
  }
  if (!isRecentSignIn(user.sessionCreatedAt)) return { error: NOT_RECENT };

  const problem = passwordsProblem(password, confirm);
  if (problem) return { error: problem };

  try {
    // `passwordCheck` sees every other way of setting one. This throws when the
    // list of leaked passwords cannot be asked.
    if (await isPasswordCompromised(password)) {
      return { error: PASSWORD_LEAKED };
    }

    await auth().api.setPassword({
      body: { newPassword: password },
      headers: await headers(),
    });
  } catch {
    return { error: FAILED };
  }
}

/**
 * Takes a service away from the account as a way in. The last way in stays:
 * without one nobody could reach the account again.
 */
export async function disconnectService(
  service: Service,
): Promise<Refused | void> {
  if (!isService(service)) return { error: FAILED };

  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };

  const held = await waysIn(user.id);
  const account = held.find(({ providerId }) => providerId === service);
  if (!account) return;

  if (held.length === 1) {
    return {
      error: `${SERVICE_NAMES[service]} is your only way to sign in. Connect another first.`,
    };
  }
  if (!isRecentSignIn(user.sessionCreatedAt)) return { error: NOT_RECENT };

  try {
    await auth().api.unlinkAccount({
      body: { accountId: account.id },
      headers: await headers(),
    });
  } catch {
    return { error: FAILED };
  }
}

/**
 * Whether it is the site's owner asking, for the menu under their name. To
 * anyone else it says no, and it says nothing of who the owner is.
 */
export async function isOwnerNow(): Promise<boolean> {
  try {
    return await isOwnerAsking();
  } catch {
    return false;
  }
}
