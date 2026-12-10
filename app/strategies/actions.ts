"use server";

import { updateTag } from "next/cache";
import { tables } from "@/lib/board-tables";
import { strategyTag } from "@/lib/cache-tags";
import { patch } from "@/lib/patch";
import { db } from "@/lib/server/db";
import { currentUser, type SessionUser } from "@/lib/server/session";
import {
  deleteOwnStrategy,
  insertStrategy,
  isLive,
  strategyForEditingRow,
  updateBoard,
  updateWords,
  type Author,
} from "@/lib/server/strategies";
import {
  canTakePart,
  checkWords,
  DAILY_CAP,
  isStrategyId,
  readBoard,
} from "@/lib/strategy-rules";

/** Why an action did nothing, and which of the form's fields it is about. */
type Refused = { error: string; field?: "title" | "description" };

const SIGNED_OUT: Refused = {
  error: "You are signed out. Sign in and try again.",
};
const FAILED: Refused = {
  error: "Something went wrong. Try again in a moment.",
};
const NOT_SAVING: Refused = {
  error: "Saving is not working right now. Your board is still here.",
};
const NOT_YOURS: Refused = {
  error: "That strategy is gone, or it is not yours to change.",
};

/** Why whoever is asking may not publish, or nothing when they may. */
function barred(user: SessionUser | null): Refused | undefined {
  if (!user) return SIGNED_OUT;

  switch (canTakePart(user)) {
    case "no-username":
      return { error: "Choose a username first." };
    case "unconfirmed":
      return { error: "Confirm your email first." };
  }
}

/**
 * A line for the log when the database let an action down. A failed query's
 * own message repeats what it was sent with, which is the player's words and
 * ids, so the line holds the error's code and nothing else.
 */
function failed(what: string, error: unknown) {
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

/**
 * Publishes a board as a new strategy of whoever is asking, and answers with
 * its id. Everything is checked here, whatever the form did: the words, the
 * board, which is read from the code, and how many the player published in
 * the last day. A copy names the strategy it came from while that one is
 * there to be seen, and stands on its own otherwise.
 */
export async function publishStrategy(input: {
  title: string;
  description: string;
  code: string;
  basedOnId?: string;
}): Promise<{ id: string } | Refused> {
  const user = await currentUser();
  const refused = barred(user);
  if (!user || refused) return refused ?? SIGNED_OUT;

  const words = checkWords(input);
  if (!words.ok) return { error: words.message, field: words.field };
  const board = readBoard(input.code, tables);
  if (!board.ok) return { error: board.message };

  let id: string | undefined;
  try {
    const from = input.basedOnId;
    const basedOnId =
      isStrategyId(from) && (await isLive(db, from)) ? from : null;

    id = await insertStrategy(db, {
      authorId: user.id,
      title: words.title,
      description: words.description,
      code: board.code,
      board: board.board,
      patch: patch.name,
      basedOnId,
    });
  } catch (error) {
    failed("Publishing a strategy", error);
    return NOT_SAVING;
  }
  if (!id) {
    return {
      error: `You have published ${DAILY_CAP} strategies today. Try again tomorrow.`,
    };
  }

  updateTag(strategyTag(id));
  return { id };
}

/** Changes the title and the description of a strategy of whoever is asking. */
export async function updateStrategyWords(
  id: string,
  input: { title: string; description: string },
): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return SIGNED_OUT;
  if (!isStrategyId(id)) return NOT_YOURS;

  const words = checkWords(input);
  if (!words.ok) return { error: words.message, field: words.field };

  try {
    if (!(await updateWords(db, id, user.id, words))) return NOT_YOURS;
  } catch (error) {
    failed("Changing a strategy's words", error);
    return FAILED;
  }

  updateTag(strategyTag(id));
}

/**
 * Changes the board of a strategy of whoever is asking. The update it was
 * first saved in stays.
 */
export async function updateStrategyBoard(
  id: string,
  input: { code: string },
): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return SIGNED_OUT;
  if (!isStrategyId(id)) return NOT_YOURS;

  const board = readBoard(input?.code, tables);
  if (!board.ok) return { error: board.message };

  try {
    const changed = await updateBoard(db, id, user.id, board.code, board.board);
    if (!changed) return NOT_YOURS;
  } catch (error) {
    failed("Changing a strategy's board", error);
    return NOT_SAVING;
  }

  updateTag(strategyTag(id));
}

/** Deletes a strategy of whoever is asking. Copies of it keep living. */
export async function deleteStrategy(id: string): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return SIGNED_OUT;
  if (!isStrategyId(id)) return NOT_YOURS;

  try {
    if (!(await deleteOwnStrategy(db, id, user.id))) return NOT_YOURS;
  } catch (error) {
    failed("Deleting a strategy", error);
    return FAILED;
  }

  updateTag(strategyTag(id));
}

/**
 * What the planner says of a strategy opened in it: its title, whose it is,
 * and whether that is whoever is asking. Nothing comes back for a strategy
 * that is hidden or not there, and the planner then shows the board alone.
 */
export async function strategyForEditing(
  id: string,
): Promise<{ title: string; author: Author; isAuthor: boolean } | null> {
  if (!isStrategyId(id)) return null;

  try {
    const found = await strategyForEditingRow(db, id);
    if (!found) return null;

    const user = await currentUser();
    return {
      title: found.title,
      author: found.author,
      isAuthor: user?.id === found.authorId,
    };
  } catch (error) {
    failed("Reading a strategy for the planner", error);
    return null;
  }
}
