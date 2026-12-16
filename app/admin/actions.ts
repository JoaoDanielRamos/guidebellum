"use server";

import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/server/db";
import { reply, sendEmail } from "@/lib/server/email";
import { failed } from "@/lib/server/log";
import {
  deleteMessageRow,
  markAnswered,
  messageToAnswer,
} from "@/lib/server/messages";
import { logAdmin, requireOwner, type AdminAction } from "@/lib/server/owner";
import {
  deleteStrategyRow,
  findStrategy,
  hideStrategy,
} from "@/lib/server/strategies";
import {
  findPlayer,
  removeUser,
  setBadge,
  strategiesOf,
} from "@/lib/server/users";
import { MESSAGE_MAX } from "@/lib/site/contact-rules";
import { FAILED, type Refused } from "@/lib/site/refused";
import { cleanText, lengthOf } from "@/lib/site/text";
import { strategyTag } from "@/lib/strategies/cache-tags";
import { isStrategyId } from "@/lib/strategies/rules";

/**
 * What the site's owner does on the Admin page. Every action here begins by
 * asking whether it is the owner asking, and ends for anyone else as a page
 * that is not there does. A test reads this file and holds each one to it.
 */

const NO_PLAYER: Refused = { error: "No player by that name." };
const NO_STRATEGY: Refused = { error: "That strategy is gone." };
const NO_MESSAGE: Refused = { error: "That message is gone." };

/**
 * What every action ends with, once its change is made: the kept pages of
 * the strategies it touched are made anew, the log gets its line, and the
 * Admin page is drawn again. The log names a player, a strategy or a
 * message, and never holds an address.
 */
async function done(
  action: AdminAction,
  target: string,
  strategyIds: Iterable<string> = [],
) {
  for (const id of new Set(strategyIds)) updateTag(strategyTag(id));

  try {
    await logAdmin(action, target);
  } catch (error) {
    // The change is made. The server's own log says the line is missing.
    failed(`Writing "${action}" to the admin log`, error);
  }

  refresh();
}

/** Gives a player the Verified badge, or takes it away. */
export async function setVerified(
  username: string,
  on: boolean,
): Promise<Refused | void> {
  await requireOwner();
  if (typeof username !== "string" || typeof on !== "boolean")
    return { error: FAILED };

  let changed;
  try {
    changed = await setBadge(db, username, on);
  } catch (error) {
    failed("Changing the Verified badge", error);
    return { error: FAILED };
  }
  if (!changed) return NO_PLAYER;

  // The badge shows beside the name on every strategy of theirs.
  await done(on ? "verify" : "unverify", changed.name, changed.strategyIds);
}

/**
 * Hides a strategy from everyone, or shows it again. Its page is gone at
 * once, and the lists follow within the minute they are kept for.
 */
export async function setHidden(
  strategyId: string,
  hidden: boolean,
): Promise<Refused | void> {
  await requireOwner();
  if (!isStrategyId(strategyId) || typeof hidden !== "boolean") {
    return NO_STRATEGY;
  }

  try {
    if (!(await hideStrategy(db, strategyId, hidden))) return NO_STRATEGY;
  } catch (error) {
    failed("Hiding a strategy", error);
    return { error: FAILED };
  }

  await done(hidden ? "hide" : "show", strategyId, [strategyId]);
}

/**
 * Deletes a strategy for good, whoever wrote it, once its title was typed.
 * Copies of it keep living.
 */
export async function deleteStrategyAsOwner(
  strategyId: string,
  confirmation: string,
): Promise<Refused | void> {
  await requireOwner({ fresh: true });
  if (!isStrategyId(strategyId) || typeof confirmation !== "string") {
    return NO_STRATEGY;
  }

  try {
    const found = await findStrategy(db, strategyId);
    if (!found) return NO_STRATEGY;
    if (confirmation.trim() !== found.title) {
      return { error: "That is not its title." };
    }
    if (!(await deleteStrategyRow(db, strategyId))) return NO_STRATEGY;
  } catch (error) {
    failed("Deleting a strategy as the owner", error);
    return { error: FAILED };
  }

  await done("delete_strategy", strategyId, [strategyId]);
}

/**
 * Deletes a player's account for good, with its strategies and its votes,
 * once the username was typed. It is the routine a player's own deleting
 * runs. The owner's own account is deleted on the account page, not here.
 */
export async function deleteUserAsOwner(
  username: string,
  confirmation: string,
): Promise<Refused | void> {
  const owner = await requireOwner({ fresh: true });
  if (typeof username !== "string" || typeof confirmation !== "string") {
    return NO_PLAYER;
  }

  let removed;
  try {
    const found = await findPlayer(db, username);
    if (!found) return NO_PLAYER;
    if (found.id === owner.id) {
      return {
        error: "This is your own account. Delete it on the Account page.",
      };
    }
    if (confirmation.trim() !== found.displayUsername) {
      return { error: "That is not their username." };
    }

    removed = await removeUser(db, found.id);
  } catch (error) {
    failed("Deleting an account as the owner", error);
    return { error: FAILED };
  }
  if (!removed) return NO_PLAYER;

  // Every kept page that showed the account, a vote or a strategy of its.
  await done("delete_user", removed.username, [
    ...removed.strategyIds,
    ...removed.repairedIds,
    ...removed.copyIds,
  ]);
}

/**
 * Answers a message from the contact box. The reply goes out from the
 * site's own address, and the message is marked as answered once it went.
 * The message is quoted under the reply only when its address is known to
 * be the sender's own.
 */
export async function replyToMessage(
  messageId: string,
  body: string,
): Promise<Refused | void> {
  await requireOwner();
  if (typeof messageId !== "string" || typeof body !== "string")
    return { error: FAILED };

  const answer = cleanText(body);
  if (!answer) return { error: "Write your reply first." };
  if (lengthOf(answer) > MESSAGE_MAX) {
    return { error: "Up to 2,000 characters." };
  }

  try {
    const message = await messageToAnswer(db, messageId);
    if (!message) return NO_MESSAGE;

    const sent = await sendEmail({
      to: message.email,
      ...reply(answer, message.proven ? message.body : null),
    });
    if (!sent) {
      return { error: "The reply could not be sent. Try again in a moment." };
    }

    await markAnswered(db, messageId);
  } catch (error) {
    failed("Answering a message", error);
    return { error: FAILED };
  }

  await done("reply", messageId);
}

/** Deletes a message from the contact box. */
export async function deleteMessage(
  messageId: string,
): Promise<Refused | void> {
  await requireOwner();
  if (typeof messageId !== "string") return NO_MESSAGE;

  try {
    if (!(await deleteMessageRow(db, messageId))) return NO_MESSAGE;
  } catch (error) {
    failed("Deleting a message", error);
    return { error: FAILED };
  }

  await done("delete_message", messageId);
}

/**
 * Makes the kept pages of a strategy, or of every strategy of a player,
 * anew. It is for after a change made by hand in the database: every action
 * above does it for what it touches.
 */
export async function refreshPages(
  of: { strategy: string } | { player: string },
): Promise<Refused | void> {
  await requireOwner();

  if (typeof of === "object" && of !== null && "strategy" in of) {
    if (!isStrategyId(of.strategy)) return NO_STRATEGY;

    await done("refresh", of.strategy, [of.strategy]);
    return;
  }
  if (typeof of !== "object" || of === null || typeof of.player !== "string") {
    return { error: FAILED };
  }

  let pages;
  try {
    pages = await strategiesOf(db, of.player);
  } catch (error) {
    failed("Reading a player's strategies", error);
    return { error: FAILED };
  }
  if (!pages) return NO_PLAYER;

  await done("refresh", pages.name, pages.strategyIds);
}
