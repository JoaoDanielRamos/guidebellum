"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DeleteStrategy } from "@/components/strategies/delete-strategy";
import { useOwnVote, Voting } from "@/components/strategies/my-votes";
import { Button, buttonStyles } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import { withNext } from "@/lib/accounts/rules";
import { strategyBoardLink } from "@/lib/board/planner-links";
import { useCopyLink } from "@/lib/site/use-copy-link";
import { useIsLive } from "@/lib/site/use-is-live";

/**
 * A strategy's score with the arrows to vote on it, beside its title. The
 * page is kept as it is for a long time and the score moves with every
 * vote, so the browser asks for it once the page is open.
 */
export function StrategyVote({ id }: { id: string }) {
  const [found, setFound] = useState<{ id: string; score: number }>();

  useEffect(() => {
    let left = false;

    fetch(`/api/strategies/scores?ids=${id}`)
      .then((answer) => (answer.ok ? answer.json() : {}))
      .then(
        (scores: Record<string, number>) => {
          const score = scores[id];
          if (!left && typeof score === "number") setFound({ id, score });
        },
        // Without an answer the page stands without its score.
        () => {},
      );

    return () => {
      left = true;
    };
  }, [id]);

  const score = found?.id === id ? found.score : undefined;

  return (
    <Frame className="px-3 py-3">
      <Voting id={id} score={score} size="large" />
    </Frame>
  );
}

type StrategyActionsProps = {
  id: string;
  /** The code of the strategy's board, as the planner's address has it. */
  code: string;
  /** The board it is laid out on, by its id. */
  boardId: string;
};

/**
 * What can be done with a strategy from its page: copy its link, and open its
 * board in the planner. For its author that is the strategy itself, with its
 * title and its description, and they can delete it. Whether the visitor is its
 * author, and how they voted, comes from the `MyVotes` around it, and the line
 * under the buttons says which.
 */
export function StrategyActions({ id, code, boardId }: StrategyActionsProps) {
  const {
    signedIn,
    known,
    waiting,
    own,
    mine,
    problem: noVote,
  } = useOwnVote(id);
  // The page is built as for a visitor who is not signed in, and stays so
  // until it is live.
  const live = useIsLive();
  const [deleting, setDeleting] = useState(false);

  const address = `/strategies/${id}`;
  const link = useCopyLink(address);
  const planner = strategyBoardLink(code, id);
  const voted =
    mine === 1
      ? "You voted this up. "
      : mine === -1
        ? "You voted this down. "
        : "";

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {own && (
          <Button kind="danger" onClick={() => setDeleting(true)}>
            Delete
          </Button>
        )}
        <Button kind="secondary" onClick={link.copy}>
          <span aria-live="polite">{link.label}</span>
        </Button>
        {waiting ? (
          // Whose strategy it is decides what this one says. Its place is
          // kept until then, so no label shows that is about to change.
          <span aria-hidden className={`${buttonStyles("main")} invisible`}>
            Edit This Board
          </span>
        ) : (
          <Link
            href={planner}
            prefetch={false}
            // A visitor who is signed in has it held back until the page
            // is live and asks whose strategy it is.
            className={`${buttonStyles("main")} ${live ? "" : "in-data-signed-in:invisible"}`}
          >
            {own ? "Edit" : "Edit This Board"}
          </Link>
        )}
      </div>
      <p className="min-h-6 text-right text-base text-text-dim">
        {noVote ? (
          <span role="alert" className="text-red-300">
            {noVote}
          </span>
        ) : own ? (
          "This is yours. You cannot vote on your own strategy."
        ) : !signedIn ? (
          <>
            <Link
              href={withNext("/sign-in", address)}
              prefetch={false}
              className="text-sky underline underline-offset-4 hover:text-white"
            >
              Sign in
            </Link>{" "}
            to vote.
          </>
        ) : (
          known && `${voted}Edit This Board opens a copy in the Board Planner.`
        )}
      </p>

      <DeleteStrategy
        id={id}
        boardId={boardId}
        open={deleting}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}
