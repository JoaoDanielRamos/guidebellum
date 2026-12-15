import { useState } from "react";
import { CostIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import { boardAddress } from "@/lib/board/code";
import type { OpenLayout, Side } from "@/lib/board/layout";
import type { Board } from "@/lib/board/types";
import { track } from "@/lib/site/analytics";
import { NO_SQUADS } from "@/lib/strategies/rules";
import { useStrategyInAddress } from "./address";
import { BUTTON, choice, SAVE } from "./buttons";

const SEAT_LABELS: Record<string, string> = { left: "Left", right: "Right" };

/** What one side has on the board. */
export type Tally = { squads: number; supply: number };

/**
 * The toolbar's own way to save the board as a strategy. A board opened from
 * a strategy has the strip over it for that, which says what saving makes,
 * so this one stands aside from the first time it is drawn, and comes back
 * if the server says the strategy is gone.
 *
 * It is only rendered in the browser.
 */
function ToolbarSave({
  gone,
  empty,
  onSave,
}: {
  /** Whether the server said the strategy in the address is gone. */
  gone: boolean;
  /** Whether the board has no squads, and so nothing to save. */
  empty: boolean;
  onSave: () => void;
}) {
  const opened = useStrategyInAddress();
  if (opened && !gone) return null;

  return (
    <button
      type="button"
      aria-disabled={empty}
      title={empty ? NO_SQUADS : undefined}
      onClick={onSave}
      className={SAVE}
    >
      Save Strategy
    </button>
  );
}

type CopyLinkProps = { code: string; layout: OpenLayout };

/**
 * Copies the link of the layout: the board's address with the layout's code.
 */
function CopyLink({ code, layout }: CopyLinkProps) {
  const [label, setLabel] = useState<
    "Copy Link" | "Link Copied" | "Copy Failed"
  >("Copy Link");

  function copy() {
    navigator.clipboard
      .writeText(window.location.origin + boardAddress(code))
      .then(
        () => {
          setLabel("Link Copied");
          track("board_layout_shared", {
            board_id: layout.board,
            squad_count: layout.squads.length,
          });
        },
        // A browser can refuse. The address bar still holds the link.
        () => setLabel("Copy Failed"),
      )
      .then(() => window.setTimeout(() => setLabel("Copy Link"), 2000));
  }

  return (
    <button type="button" onClick={copy} className={BUTTON}>
      <span aria-live="polite">{label}</span>
    </button>
  );
}

type ToolbarProps = {
  boards: Board[];
  layout: OpenLayout;
  code: string;
  /**
   * Counted apart: a squad is the enemy's when it stands on the enemy's ground.
   */
  tally: Record<Side, Tally>;
  canUndo: boolean;
  /** Whether there is nothing on the board to clear. */
  isClear: boolean;
  /**
   * Whether the page is the browser's own yet, which alone knows its address.
   */
  isLive: boolean;
  /** Whether the server said the strategy in the address is gone. */
  strategyGone: boolean;
  onBoard: (id: string) => void;
  onSeat: (id: string) => void;
  onUndo: () => void;
  onClear: () => void;
  onSave: () => void;
};

/**
 * The board and the side to lay out, what stands on it, and what to do with it
 * all.
 */
export function Toolbar({
  boards,
  layout,
  code,
  tally,
  canUndo,
  isClear,
  isLive,
  strategyGone,
  onBoard,
  onSeat,
  onUndo,
  onClear,
  onSave,
}: ToolbarProps) {
  const { on: board, at: seat, squads } = layout;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div role="group" aria-label="Board" className="flex flex-wrap gap-1.5">
        {boards.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === board.id}
            onClick={() => onBoard(id)}
            className={choice(id === board.id)}
          >
            {name}
          </button>
        ))}
      </div>

      {board.seats.length > 1 && (
        <div
          role="group"
          aria-label="Your side"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="mr-1 text-text-dim">Your side</span>
          {board.seats.map(({ id }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === seat.id}
              onClick={() => onSeat(id)}
              className={choice(id === seat.id)}
            >
              {SEAT_LABELS[id] ?? id}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:ml-auto">
        {/* Both are always shown, so the first enemy squad does not push the page about. */}
        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xl tabular-nums">
          <div className="flex items-center gap-2.5 text-white">
            <dt className="sr-only">Your squads</dt>
            <dd>
              <RunningNumber value={tally.yours.squads} />{" "}
              {tally.yours.squads === 1 ? "squad" : "squads"}
            </dd>
            <dd className="flex items-center gap-1.5 font-semibold text-credit">
              <CostIcon className="size-5" />
              <RunningNumber value={tally.yours.supply} />
            </dd>
          </div>
          <div className="flex items-center gap-2.5 text-red-300">
            <dt>Enemy</dt>
            <dd>
              <RunningNumber value={tally.enemy.squads} />
            </dd>
            <dd className="flex items-center gap-1.5 font-semibold">
              <CostIcon className="size-5" />
              <RunningNumber value={tally.enemy.supply} />
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-disabled={!canUndo}
            onClick={onUndo}
            className={BUTTON}
          >
            Undo
          </button>
          <button
            type="button"
            aria-disabled={isClear}
            onClick={onClear}
            className={BUTTON}
          >
            Clear Board
          </button>
          <CopyLink code={code} layout={layout} />
          {isLive ? (
            <ToolbarSave
              gone={strategyGone}
              empty={squads.length === 0}
              onSave={onSave}
            />
          ) : (
            // The address is not known yet, and it says whether this one
            // shows. Its place is kept, so nothing moves when it does.
            <span aria-hidden className={`${SAVE} invisible`}>
              Save Strategy
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
