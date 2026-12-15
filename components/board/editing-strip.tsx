"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { DeleteStrategy } from "@/components/strategies/delete-strategy";
import { Button, buttonStyles } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import { track } from "@/lib/site/analytics";
import { strategyForEditing, type ForEditing } from "@/lib/strategies/actions";
import { isStrategyId, NO_SQUADS } from "@/lib/strategies/rules";

/**
 * The strategy a board was opened from, as the server last said of it: its
 * title, whose it is, whether that is the visitor, and for its author what
 * can be changed from the planner.
 */
export type Opened = ForEditing & { id: string };

const LABEL = "font-display text-xs tracking-[0.12em] uppercase text-sky";

type EditingStripProps = {
  boardId: string;
  /** Whether the board has no squads, and so nothing to save. */
  empty: boolean;
  /** Whether the author typed a title or a description that is not saved yet. */
  titleOrDescriptionChanged: boolean;
  /**
   * The strategy in the address, as this strip last told of it: nothing
   * while the server is asked, and null when it is gone.
   */
  opened: Opened | null | undefined;
  /** Told what the server says of it, and nothing when the board leaves it. */
  onOpened: (opened: Opened | null | undefined) => void;
  /** Asks for the save dialog, which makes a new strategy. */
  onSave: () => void;
  /**
   * Asks for the window that saves the board, the title and the description to
   * this one.
   */
  onSaveChanges: () => void;
};

/**
 * The strip over a board that was opened from a strategy, which the address
 * names after `?strategy=`. Its author can save the changes back
 * to it, and delete it. Anyone else can save a copy, which is a strategy of
 * their own.
 *
 * It is only rendered in the browser: the server is asked whose strategy it
 * is once the page is on screen, so the page stays the same for everyone.
 */
export function EditingStrip({
  boardId,
  empty,
  titleOrDescriptionChanged,
  opened,
  onOpened,
  onSave,
  onSaveChanges,
}: EditingStripProps) {
  const asked = useSearchParams().get("strategy");
  const id = asked && isStrategyId(asked) ? asked : undefined;
  const [deleting, setDeleting] = useState(false);
  const tell = useEffectEvent(onOpened);

  useEffect(() => {
    if (!id) return;

    let left = false;
    strategyForEditing(id).then(
      (answer) => {
        if (left) return;

        tell(answer && { ...answer, id });
        if (answer) {
          track("strategy_opened_in_planner", { own: answer.isAuthor });
        }
      },
      // Without an answer the board is a board like any other.
      () => {
        if (!left) tell(null);
      },
    );

    return () => {
      left = true;
      tell(undefined);
    };
  }, [id]);

  const strategy = opened?.id === id ? opened : undefined;
  if (!strategy) return null;

  const page = `/strategies/${strategy.id}`;
  const nothing = empty ? NO_SQUADS : undefined;

  return (
    <Frame
      tone="lit"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
    >
      {strategy.isAuthor ? (
        <>
          <p className={LABEL}>Editing</p>
          <span className="min-w-0 font-display text-lg wrap-anywhere text-white">
            {strategy.title}
          </span>
          {titleOrDescriptionChanged ? (
            <span className="text-base text-credit-soft">
              Your new title and description wait for Save Changes.
            </span>
          ) : (
            <span className="text-base text-text-dim">
              Save Changes also lets you change the title and description.
            </span>
          )}
          {/* On a phone the one that saves comes first and the one that
              deletes last, each across the bar. */}
          <div className="ml-auto grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <Button
              kind="danger"
              className="order-last col-span-2 sm:order-none sm:mr-2"
              onClick={() => setDeleting(true)}
            >
              Delete Strategy
            </Button>
            <Link href="/board" className={buttonStyles("secondary")}>
              Stop Editing
            </Link>
            <Button
              kind="secondary"
              aria-disabled={empty}
              title={nothing}
              onClick={onSave}
            >
              Save as New
            </Button>
            <Button
              kind="main"
              className="order-first col-span-2 sm:order-none"
              aria-disabled={empty}
              title={nothing}
              onClick={onSaveChanges}
            >
              Save Changes
            </Button>
          </div>
          <DeleteStrategy
            id={strategy.id}
            boardId={boardId}
            open={deleting}
            onClose={() => setDeleting(false)}
            keepsWayBack
            onDeleted={() => {
              // The board stays, as a board like any other.
              setDeleting(false);
              onOpened(null);
            }}
          />
        </>
      ) : (
        <>
          <p className={LABEL}>A copy of</p>
          <Link
            href={page}
            className="min-w-0 font-display text-lg wrap-anywhere text-white hover:text-sky"
          >
            {strategy.title}
          </Link>
          <span className="flex items-center gap-2 text-lg">
            <span>
              by{" "}
              <Link
                href={`/players/${strategy.author.displayUsername}`}
                className="ph-no-capture text-sky hover:text-white"
              >
                {strategy.author.displayUsername}
              </Link>
            </span>
            {strategy.author.verified && <VerifiedBadge />}
          </span>
          <span className="text-base text-text-dim">
            Saving makes a new strategy of yours. Theirs stays as it is.
          </span>
          <div className="ml-auto flex gap-2">
            <Button
              kind="main"
              aria-disabled={empty}
              title={nothing}
              onClick={onSave}
            >
              Save as My Strategy
            </Button>
          </div>
        </>
      )}
    </Frame>
  );
}
