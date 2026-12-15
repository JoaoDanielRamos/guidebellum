"use server";

import { updateTag } from "next/cache";
import { tables } from "@/lib/board/tables";
import { gameUpdate } from "@/lib/game/game-update";
import { db } from "@/lib/server/db";
import { limitKey, withinLimit } from "@/lib/server/limits";
import { failed } from "@/lib/server/log";
import { currentUser, type SessionUser } from "@/lib/server/session";
import {
  deleteOwnStrategy,
  insertStrategy,
  isLive,
  saveWhole,
  strategyForEditingRow,
  updateBoard,
  updateTitleAndDescription,
  type Author,
} from "@/lib/server/strategies";
import { castVote, votesOf, type OwnVote } from "@/lib/server/votes";
import { strategyTag } from "@/lib/strategies/cache-tags";
import {
  canTakePart,
  checkTitleAndDescription,
  DAILY_CAP,
  EDIT_LIMIT,
  isStrategyId,
  isVote,
  MY_VOTES_MAX,
  readBoard,
  TOO_FAST,
  VOTE_LIMIT,
  type TitleAndDescription,
  type Vote,
} from "@/lib/strategies/rules";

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
const NO_VOTE: Refused = {
  error: "That strategy is gone, or it is your own.",
};
const SLOW_DOWN: Refused = { error: TOO_FAST };

/**
 * Whether a player may change one of their strategies now, counting this
 * change. Votes are counted apart from changes.
 */
const mayEdit = (userId: string) =>
  withinLimit(db, limitKey("edit", userId), EDIT_LIMIT);

/** Why whoever is asking may not publish or vote, or nothing when they may. */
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
 * Publishes a board as a new strategy of whoever is asking, and answers with
 * its id. Everything is checked here, whatever the form did: the title and the
 * description, the board, which is read from the code, and how many the player
 * published in the last day. A copy names the strategy it came from while that
 * one is there to be seen, and stands on its own otherwise.
 */
export async function publishStrategy(
  input: TitleAndDescription & { code: string; basedOnId?: string },
): Promise<{ id: string } | Refused> {
  const user = await currentUser();
  const refused = barred(user);
  if (!user || refused) return refused ?? SIGNED_OUT;

  const checked = checkTitleAndDescription(input);
  if (!checked.ok) return { error: checked.message, field: checked.field };
  const board = readBoard(input.code, tables);
  if (!board.ok) return { error: board.message };

  let id: string | undefined;
  try {
    const from = input.basedOnId;
    const basedOnId =
      isStrategyId(from) && (await isLive(db, from)) ? from : null;

    id = await insertStrategy(db, {
      authorId: user.id,
      title: checked.title,
      description: checked.description,
      code: board.code,
      board: board.board,
      gameUpdate: gameUpdate.name,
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
export async function updateStrategyTitleAndDescription(
  id: string,
  input: TitleAndDescription,
): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return SIGNED_OUT;
  if (!isStrategyId(id)) return NOT_YOURS;

  const checked = checkTitleAndDescription(input);
  if (!checked.ok) return { error: checked.message, field: checked.field };

  try {
    if (!(await mayEdit(user.id))) return SLOW_DOWN;
    if (!(await updateTitleAndDescription(db, id, user.id, checked)))
      return NOT_YOURS;
  } catch (error) {
    failed("Changing a strategy's title and description", error);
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
    if (!(await mayEdit(user.id))) return SLOW_DOWN;

    const changed = await updateBoard(db, id, user.id, board.code, board.board);
    if (!changed) return NOT_YOURS;
  } catch (error) {
    failed("Changing a strategy's board", error);
    return NOT_SAVING;
  }

  updateTag(strategyTag(id));
}

/**
 * Changes the board, the title and the description of a strategy of whoever is
 * asking, as one: all are saved, or neither is. Each is checked as its own
 * action checks it, and refused in the same words.
 */
export async function updateStrategy(
  id: string,
  input: TitleAndDescription & { code: string },
): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return SIGNED_OUT;
  if (!isStrategyId(id)) return NOT_YOURS;

  try {
    if (!(await mayEdit(user.id))) return SLOW_DOWN;

    const saved = await saveWhole(db, id, user.id, input, tables);
    if (saved === false) return NOT_YOURS;
    if (saved !== true) return { error: saved.message, field: saved.field };
  } catch (error) {
    failed("Changing a strategy's board, title and description", error);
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
    if (!(await mayEdit(user.id))) return SLOW_DOWN;
    if (!(await deleteOwnStrategy(db, id, user.id))) return NOT_YOURS;
  } catch (error) {
    failed("Deleting a strategy", error);
    return FAILED;
  }

  updateTag(strategyTag(id));
}

/** What the planner is told of a strategy opened in it. */
export type ForEditing = {
  title: string;
  author: Author;
  isAuthor: boolean;
  /**
   * What its author can change from the planner, as it is saved: only its
   * author is sent it.
   */
  saved?: { description: string | null; code: string; gameUpdate: string };
};

/**
 * What the planner says of a strategy opened in it: its title, whose it is,
 * and whether that is whoever is asking. Its author also gets what Save
 * Changes starts from. Nothing comes back for a strategy that is hidden or
 * not there, and the planner then shows the board alone.
 */
export async function strategyForEditing(
  id: string,
): Promise<ForEditing | null> {
  if (!isStrategyId(id)) return null;

  try {
    const found = await strategyForEditingRow(db, id);
    if (!found) return null;

    const user = await currentUser();
    const isAuthor = user?.id === found.authorId;
    return {
      title: found.title,
      author: found.author,
      isAuthor,
      ...(isAuthor && {
        saved: {
          description: found.description,
          code: found.code,
          gameUpdate: found.gameUpdate,
        },
      }),
    };
  } catch (error) {
    failed("Reading a strategy for the planner", error);
    return null;
  }
}

/**
 * Casts the vote of whoever is asking on a strategy: up, down, or taken
 * back with 0. It answers with the new score, which is counted from the
 * votes as this one is written. Nothing kept is thrown away for it: what
 * other visitors see catches up within the minute their answers are kept.
 */
export async function vote(
  id: string,
  value: Vote,
): Promise<{ score: number } | Refused> {
  const user = await currentUser();
  if (!user) return { error: "Sign in to vote." };
  const refused = barred(user);
  if (refused) return refused;
  if (!isStrategyId(id) || !isVote(value)) return NO_VOTE;

  try {
    if (!(await withinLimit(db, limitKey("vote", user.id), VOTE_LIMIT))) {
      return SLOW_DOWN;
    }

    const score = await castVote(db, id, user.id, value);

    return score === null ? NO_VOTE : { score };
  } catch (error) {
    failed("Voting", error);
    return FAILED;
  }
}

/**
 * How whoever is asking stands to the strategies a page shows: the vote
 * they cast on each, or that it is their own. A page asks from a browser
 * that someone signed in on, and gets nothing for anyone else, so the page
 * itself stays the same for everyone.
 */
export async function myVotes(ids: string[]): Promise<Record<string, OwnVote>> {
  if (
    !Array.isArray(ids) ||
    ids.length > MY_VOTES_MAX ||
    !ids.every(isStrategyId)
  ) {
    return {};
  }

  try {
    const user = await currentUser();

    return user ? await votesOf(db, user.id, [...new Set(ids)]) : {};
  } catch (error) {
    failed("Reading a player's votes", error);
    return {};
  }
}
