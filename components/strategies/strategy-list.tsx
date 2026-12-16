"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId } from "react";
import {
  Notice,
  StrategyRows,
  useStrategyRows,
  WaitingRows,
} from "@/components/strategies/strategy-rows";
import { CONTROL } from "@/components/ui/control";
import { frameStyles } from "@/components/ui/frame";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { track } from "@/lib/site/analytics";
import type { RowArt } from "@/lib/strategies/list";
import {
  listQueryString,
  readListQuery,
  type ListQuery,
} from "@/lib/strategies/rules";

const PILL =
  "px-4 py-1.5 font-display text-sm uppercase transition duration-150 hover:brightness-125";

/**
 * The link to the planner, where a strategy starts. It asks for an empty
 * board: left to itself the planner brings back the last one that was on it.
 */
export function NewStrategy({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/board?new=1"
      className={`${frameStyles({ shape: "button", tone: "active" })} ${PILL} text-white ${className}`}
    >
      + New Strategy
    </Link>
  );
}

/** What the list is narrowed and sorted by. */
type View = Pick<ListQuery, "board" | "sort" | "updates">;

/** A change to that, as a control hands it over: not yet checked. */
type Change = Partial<Record<keyof View, string>>;

type ToolbarProps = {
  query: View;
  /** The name of the game's update of the day. */
  current: string;
  /** The boards a strategy can be on, in the order they are offered. */
  boards: { id: string; name: string }[];
  show: (change: Change) => void;
};

/** The controls over the list: which board, which update, which order. */
function Toolbar({ query, current, boards, show }: ToolbarProps) {
  const sortId = useId();

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
      <div role="group" aria-label="Board" className="flex flex-wrap gap-1.5">
        {[{ id: "all", name: "All" }, ...boards].map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={query.board === id}
            onClick={() => show({ board: id })}
            className={`${PILL} ${
              query.board === id
                ? `${frameStyles({ shape: "button", tone: "active" })} text-white`
                : `${frameStyles({ shape: "button", tone: "raised" })} text-sky hover:text-white`
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-base text-text-dim hover:text-white">
        <input
          type="checkbox"
          checked={query.updates === "current"}
          onChange={(event) =>
            show({ updates: event.target.checked ? "current" : "all" })
          }
          className="peer sr-only"
        />
        <span className="grid size-5 shrink-0 place-items-center border border-edge-bright/60 text-transparent peer-checked:border-edge-bright peer-checked:bg-signal peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky">
          <CheckIcon className="size-3.5" />
        </span>
        {current} only
      </label>

      <div className="ml-auto flex flex-wrap items-center gap-3">
        <label htmlFor={sortId} className="text-base text-text-dim">
          Sort by
        </label>
        <span className="relative">
          <select
            id={sortId}
            value={query.sort}
            onChange={(event) => show({ sort: event.target.value })}
            className={`${CONTROL} min-w-36 appearance-none pr-8 pl-3 text-base text-white`}
          >
            <option value="new">New</option>
            <option value="top">Top Rated</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-sky" />
        </span>
        <NewStrategy />
      </div>
    </div>
  );
}

type StrategyListWaitingProps = Pick<ToolbarProps, "current" | "boards">;

/**
 * What stands where the list will be, in the page as it is first sent: the
 * controls as the plain address has them, so that nothing moves when the
 * list takes over, and rows that hold the place of the ones on their way.
 */
export function StrategyListWaiting(props: StrategyListWaitingProps) {
  return (
    <div aria-busy="true">
      <Toolbar
        {...props}
        query={readListQuery(new URLSearchParams())}
        show={() => {}}
      />
      <WaitingRows />
    </div>
  );
}

type StrategyListProps = StrategyListWaitingProps & { art: RowArt };

/**
 * The list of strategies, with the board, the update and the order it is
 * narrowed and sorted by. Those are in the address, so a view of the list
 * can be linked to and the back button walks through the views. The rows
 * come from the browser, a page of them at a time.
 */
export function StrategyList({ current, boards, art }: StrategyListProps) {
  const params = useSearchParams();
  // Where Show More goes on from is the list's own business: an address
  // that names a place is read without it.
  const asked = readListQuery(new URLSearchParams(params.toString()));
  const query: View = {
    board: asked.board,
    sort: asked.sort,
    updates: asked.updates,
  };
  const key = listQueryString(query);
  const rows = useStrategyRows(key);

  /** Changes what the list shows, by changing its address. */
  function show(change: Change) {
    const next = readListQuery(new URLSearchParams({ ...query, ...change }));
    const text = listQueryString(next);
    if (text === key) return;

    window.history.pushState(
      null,
      "",
      text ? `?${text}` : window.location.pathname,
    );
    track("strategies_filtered", {
      board: next.board,
      sort: next.sort,
      current_update_only: next.updates === "current",
    });
  }

  const board = boards.find(({ id }) => id === query.board)?.name;

  return (
    <div aria-busy={!rows.shown && !rows.problem}>
      <Toolbar query={query} current={current} boards={boards} show={show} />
      <StrategyRows
        rows={rows}
        current={current}
        boards={boards}
        art={art}
        empty={
          <Notice title="No strategies here yet">
            <p className="mt-2 text-lg">
              Nobody has shared a {board ? `${board} ` : ""}board
              {query.updates === "current" ? ` on ${current}` : " yet"}. Be the
              first.
            </p>
            <NewStrategy className="mt-5 inline-block" />
          </Notice>
        }
      />
    </div>
  );
}
