"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DeleteStrategy } from "@/components/strategies/delete-strategy";
import { useOwnVote, Voting } from "@/components/strategies/my-votes";
import {
  SaveDialog,
  type SavedBoard,
} from "@/components/strategies/save-dialog";
import { Button, buttonStyles } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import { ChevronDownIcon } from "@/components/ui/icons";
import {
  MENU_ITEM,
  MENU_PANEL,
  usePopoverMenu,
} from "@/components/ui/popover-menu";
import { withNext } from "@/lib/accounts/rules";
import { boardAddress } from "@/lib/board/code";
import type { YourPlan } from "@/lib/board/placement";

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

const never = () => () => {};

type StrategyActionsProps = {
  id: string;
  /** The code of the strategy's board, as the planner's address has it. */
  code: string;
  title: string;
  description: string | null;
  board: SavedBoard;
  yourPlan: YourPlan;
};

/**
 * What can be done with a strategy from its page: copy its link, and open its
 * board in the planner. Its author gets one Edit in that place, with a menu for
 * the board and for the title and description, and can delete it. Whether the
 * visitor is its author, and how they voted, comes from the `MyVotes` around
 * it, and the line under the buttons says which.
 */
export function StrategyActions({
  id,
  code,
  title,
  description,
  board,
  yourPlan,
}: StrategyActionsProps) {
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
  const live = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const menu = usePopoverMenu();
  const edit = menu.button.ref;
  const [copy, setCopy] = useState<"Copy Link" | "Link Copied" | "Copy Failed">(
    "Copy Link",
  );
  const [open, setOpen] = useState<"title-and-description" | "delete">();

  // The window for the title and description gives the keyboard back to Edit as
  // it closes.
  const wasEditing = useRef(false);
  useEffect(() => {
    if (open === "title-and-description") {
      wasEditing.current = true;
      return;
    }
    if (!wasEditing.current) return;

    wasEditing.current = false;
    edit.current?.focus();
  }, [open, edit]);

  const address = `/strategies/${id}`;
  const planner = `${boardAddress(code)}?strategy=${id}`;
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
          <Button kind="danger" onClick={() => setOpen("delete")}>
            Delete
          </Button>
        )}
        <Button kind="secondary" onClick={copyLink}>
          <span aria-live="polite">{copy}</span>
        </Button>
        {own ? (
          <>
            <Button {...menu.button} kind="main" className="gap-2">
              Edit
              <ChevronDownIcon className="size-3.5 shrink-0" />
            </Button>
            <div
              {...menu.panel}
              className={`${MENU_PANEL} w-max max-w-[calc(100vw-1rem)]`}
            >
              <Frame tone="lit" className="py-2">
                <Link
                  href={planner}
                  prefetch={false}
                  onClick={menu.close}
                  className={MENU_ITEM}
                >
                  Edit Board
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    menu.close();
                    setOpen("title-and-description");
                  }}
                  className={MENU_ITEM}
                >
                  Edit Title and Description
                </button>
              </Frame>
            </div>
          </>
        ) : waiting ? (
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
            Edit This Board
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

      <SaveDialog
        code={code}
        yourPlan={yourPlan}
        mode={
          open === "title-and-description"
            ? { kind: "title-and-description", id, title, description }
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
