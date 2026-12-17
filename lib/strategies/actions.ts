"use server";

import { tables } from "@/lib/board/tables";
import { gameUpdate } from "@/lib/game/game-update";
import { db } from "@/lib/server/db";
import { mayAct } from "@/lib/server/limits";
import { failed } from "@/lib/server/log";
import { currentUser, type SessionUser } from "@/lib/server/session";
import {
  deleteOwnStrategy,
  insertStrategy,
  isLive,
  strategyForEditingRow,
  updateOwnStrategy,
  type Author,
} from "@/lib/server/strategies";
import { castVote, votesOf, type OwnVote } from "@/lib/server/votes";
import { FAILED, SIGNED_OUT, type Refused } from "@/lib/site/refused";
import { refreshStrategyPages } from "@/lib/strategies/cache-tags";
import {
  canTakePart,
  checkTitleAndDescription,
  DAILY_CAP,
  isStrategyId,
  isVote,
  IDS_AT_ONCE,
  readBoard,
  type TitleAndDescription,
  type Vote,
} from "@/lib/strategies/rules";

const NOT_SAVING: Refused = {
  error: "Saving is not working right now. Your board is still here.",
};
const NOT_YOURS: Refused = {
  error: "That strategy is gone, or it is not yours to change.",
};
const NO_VOTE: Refused = {
  error: "That strategy is gone, or it is your own.",
};
const SLOW_DOWN: Refused = {
  error: "That's a lot at once. Wait a minute, then try again.",
};

/** Why whoever is asking may not publish or vote, or nothing when they may. */
function barred(user: SessionUser | null): Refused | undefined {
  if (!user) return { error: SIGNED_OUT };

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
): Promise<{ id: string } | Refused<keyof TitleAndDescription>> {
  const user = await currentUser();
  const refused = barred(user);
  if (!user || refused) return refused ?? { error: SIGNED_OUT };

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

  refreshStrategyPages([id]);
  return { id };
}

/**
 * Changes the title and the description of a strategy of whoever is asking,
 * and its board where one is sent, as one: all are saved, or none is.
 */
export async function updateStrategy(
  id: string,
  input: TitleAndDescription & { code?: string },
): Promise<Refused<keyof TitleAndDescription> | void> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };
  if (!isStrategyId(id)) return NOT_YOURS;

  try {
    if (!(await mayAct(db, "edit", user.id))) return SLOW_DOWN;

    const saved = await updateOwnStrategy(db, id, user.id, input, tables);
    if (saved === false) return NOT_YOURS;
    if (saved !== true) return saved;
  } catch (error) {
    failed("Changing a strategy", error);
    return input?.code === undefined ? { error: FAILED } : NOT_SAVING;
  }

  refreshStrategyPages([id]);
}

/** Deletes a strategy of whoever is asking. Copies of it keep living. */
export async function deleteStrategy(id: string): Promise<Refused | void> {
  const user = await currentUser();
  if (!user) return { error: SIGNED_OUT };
  if (!isStrategyId(id)) return NOT_YOURS;

  try {
    if (!(await mayAct(db, "edit", user.id))) return SLOW_DOWN;
    if (!(await deleteOwnStrategy(db, id, user.id))) return NOT_YOURS;
  } catch (error) {
    failed("Deleting a strategy", error);
    return { error: FAILED };
  }

  refreshStrategyPages([id]);
}

/** What the planner is told of a strategy opened in it. */
export type ForEditing = {
  title: string;
  author: Author;
  isAuthor: boolean;
  /**
   * What its author can change from the planner, as it is saved: only its
   * author is sent it. The code is that of the board as the planner opens it,
   * without what the game no longer has, so a board from before an update does
   * not count as changed before anyone touched it. `hasGone` says whether
   * something was left out that way, which saving the board makes final.
   */
  saved?: { description: string | null; code: string; hasGone: boolean };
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
    const board = readBoard(found.code, tables);
    return {
      title: found.title,
      author: found.author,
      isAuthor,
      ...(isAuthor && {
        saved: {
          description: found.description,
          code: board.ok ? board.code : found.code,
          hasGone: board.ok && board.hadGone,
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
    if (!(await mayAct(db, "vote", user.id))) {
      return SLOW_DOWN;
    }

    const score = await castVote(db, id, user.id, value);

    return score === null ? NO_VOTE : { score };
  } catch (error) {
    failed("Voting", error);
    return { error: FAILED };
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
    ids.length > IDS_AT_ONCE ||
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
