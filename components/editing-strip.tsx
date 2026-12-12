"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import {
  strategyForEditing,
  updateStrategyBoard,
} from "@/app/strategies/actions";
import { Button, buttonStyles } from "@/components/button";
import { Frame } from "@/components/frame";
import { VerifiedBadge } from "@/components/verified-badge";
import { track } from "@/lib/analytics";
import { FAILED } from "@/lib/auth-client";
import { isStrategyId, NO_SQUADS } from "@/lib/strategy-rules";

/** The strategy a board was opened from, and whether it is the visitor's own. */
export type Opened = { id: string; own: boolean };

type Found = NonNullable<Awaited<ReturnType<typeof strategyForEditing>>> & {
  id: string;
};

const LABEL = "font-display text-xs tracking-[0.12em] uppercase text-sky";

type EditingStripProps = {
  /** The code of the board as it now stands. */
  code: string;
  boardId: string;
  /** Whether the board has no squads, and so nothing to save. */
  empty: boolean;
  /** Told which strategy is open once the server has said, and when none is. */
  onOpened: (opened: Opened | undefined) => void;
  /** Asks for the save dialog, which makes a new strategy. */
  onSave: () => void;
};

/**
 * The strip over a board that was opened from a strategy, which the address
 * names after `?strategy=`. Its author can save the board back to it. Anyone
 * else can save a copy, which is a strategy of their own.
 *
 * It is only rendered in the browser: the server is asked whose strategy it
 * is once the page is on screen, so the page stays the same for everyone.
 */
export function EditingStrip({
  code,
  boardId,
  empty,
  onOpened,
  onSave,
}: EditingStripProps) {
  const router = useRouter();
  const asked = useSearchParams().get("strategy");
  const id = asked && isStrategyId(asked) ? asked : undefined;
  const [found, setFound] = useState<Found>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const tell = useEffectEvent(onOpened);

  useEffect(() => {
    if (!id) return;

    let left = false;
    strategyForEditing(id).then(
      (answer) => {
        if (left || !answer) return;

        setFound({ ...answer, id });
        tell({ id, own: answer.isAuthor });
        track("strategy_opened_in_planner", { own: answer.isAuthor });
      },
      // Without an answer the board is a board like any other.
      () => {},
    );

    return () => {
      left = true;
      tell(undefined);
    };
  }, [id]);

  const strategy = found?.id === id ? found : undefined;
  if (!strategy) return null;

  const page = `/strategies/${strategy.id}`;

  async function saveChanges() {
    if (busy || empty || !strategy) return;

    setFailed(undefined);
    setBusy(true);
    try {
      const refused = await updateStrategyBoard(strategy.id, { code });
      if (!refused) {
        track("strategy_updated", { board_id: boardId, part: "board" });
        router.push(page);
        return;
      }
      setFailed(refused.error);
    } catch {
      setFailed(FAILED);
    }
    setBusy(false);
  }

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
          <span className="text-base text-text-dim">
            Changes are not saved until you save them.
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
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
              aria-disabled={empty || busy}
              title={nothing}
              onClick={saveChanges}
            >
              Save Changes
            </Button>
          </div>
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

      <p role="alert" className="w-full text-base text-red-300 empty:hidden">
        {failed}
      </p>
    </Frame>
  );
}
