"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, buttonStyles } from "@/components/button";
import { DeleteStrategy } from "@/components/delete-strategy";
import { Frame } from "@/components/frame";
import { useStand, Voting } from "@/components/my-votes";
import { SaveDialog, type SavedBoard } from "@/components/save-dialog";
import { withNext } from "@/lib/account-rules";
import { boardAddress } from "@/lib/board-code";
import type { Plan } from "@/lib/placement";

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
  title: string;
  description: string | null;
  board: SavedBoard;
  plan: Plan;
};

/**
 * What can be done with a strategy from its page: copy its link, and open
 * its board in the planner. Its author can also change its words and delete
 * it. Whether the visitor is its author, and how they voted, comes from the
 * `MyVotes` around it, and the line under the buttons says which.
 */
export function StrategyActions({
  id,
  code,
  title,
  description,
  board,
  plan,
}: StrategyActionsProps) {
  const { signedIn, known, own, mine, problem: noVote } = useStand(id);
  const [copy, setCopy] = useState<"Copy Link" | "Link Copied" | "Copy Failed">(
    "Copy Link",
  );
  const [open, setOpen] = useState<"words" | "delete">();

  const address = `/strategies/${id}`;
  const voted =
    mine === 1
      ? "You voted this up. "
      : mine === -1
        ? "You voted this down. "
        : "";

  function copyLink() {
    navigator.clipboard
      .writeText(window.location.origin + address)
      .then(
        () => setCopy("Link Copied"),
        // A browser can refuse. The address bar still holds the link.
        () => setCopy("Copy Failed"),
      )
      .then(() => window.setTimeout(() => setCopy("Copy Link"), 2000));
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {own && (
          <>
            <Button kind="secondary" onClick={() => setOpen("words")}>
              Edit Details
            </Button>
            <Button kind="danger" onClick={() => setOpen("delete")}>
              Delete
            </Button>
          </>
        )}
        <Button kind="secondary" onClick={copyLink}>
          <span aria-live="polite">{copy}</span>
        </Button>
        <Link
          href={`${boardAddress(code)}?strategy=${id}`}
          prefetch={false}
          className={buttonStyles("main")}
        >
          Edit This Board
        </Link>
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

      <SaveDialog
        code={code}
        plan={plan}
        mode={
          open === "words"
            ? { kind: "words", id, title, description }
            : undefined
        }
        board={board}
        specialists={[]}
        onClose={() => setOpen(undefined)}
      />
      <DeleteStrategy
        id={id}
        boardId={board.id}
        open={open === "delete"}
        onClose={() => setOpen(undefined)}
      />
    </div>
  );
}
