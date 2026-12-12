"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/button";
import { CONTROL } from "@/components/control";
import { Frame, frameStyles } from "@/components/frame";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { StrategyRow, type RowArt } from "@/components/strategy-row";
import { track } from "@/lib/analytics";
import type { ListAnswer, ListedStrategy } from "@/lib/strategy-list";
import {
  listQueryString,
  readListQuery,
  type ListQuery,
} from "@/lib/strategy-rules";

/** How many rows have their pictures fetched at once: the ones seen first. */
const FIRST_ROWS = 4;

/** How many rows stand in for a list that is on its way. */
const WAITING_ROWS = 4;

const PILL =
  "px-4 py-1.5 font-display text-sm uppercase transition duration-150 hover:brightness-125";

/** Where a stretch of the list is asked for. */
const addressOf = (query: ListQuery) => {
  const text = listQueryString(query);
  return `/api/strategies${text && `?${text}`}`;
};

/** A stretch of the list, or a refusal when the server has none to give. */
async function stretchOf(query: ListQuery): Promise<ListAnswer> {
  const answer = await fetch(addressOf(query));
  if (!answer.ok) throw new Error(`The list answered ${answer.status}.`);

  return answer.json();
}

/** The link to the planner, where a strategy starts. */
function NewStrategy({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/board"
      className={`${frameStyles({ shape: "button", tone: "active" })} ${PILL} text-white ${className}`}
    >
      + New Strategy
    </Link>
  );
}

/** Rows that hold the place of a list on its way, with a light crossing them. */
function WaitingRows() {
  return (
    <div className="mt-6 space-y-3" aria-hidden="true">
      {Array.from({ length: WAITING_ROWS }, (_, at) => (
        <Frame key={at} className="h-52 md:h-58">
          <div className="absolute inset-px bg-linear-105 from-transparent from-35% via-edge-bright/10 to-transparent to-65% bg-size-[300%_100%] motion-safe:animate-sweep" />
        </Frame>
      ))}
    </div>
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
            <option value="top">Top</option>
            <option value="new">New</option>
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

/** What has come of a list: for which address, and where it goes on from. */
type Loaded = { key: string; items: ListedStrategy[]; next?: string };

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

  const [loaded, setLoaded] = useState<Loaded>();
  /** The address whose list did not come, and which try at it that was. */
  const [failed, setFailed] = useState<{ key: string; tries: number }>();
  const [tries, setTries] = useState(0);
  /** The place Show More is fetching from, or the one it could not fetch. */
  const [more, setMore] = useState<{ at: string; state: "busy" | "failed" }>();

  useEffect(() => {
    let left = false;

    stretchOf(readListQuery(new URLSearchParams(key))).then(
      (answer) => {
        if (!left) setLoaded({ key, items: answer.items, next: answer.next });
      },
      () => {
        if (!left) setFailed({ key, tries });
      },
    );

    return () => {
      left = true;
    };
  }, [key, tries]);

  const shown = loaded?.key === key ? loaded : undefined;
  const hasFailed = !shown && failed?.key === key && failed.tries === tries;
  const place = shown?.next ? `${key}#${shown.next}` : undefined;
  const moreState = more && more.at === place ? more.state : undefined;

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

  function showMore() {
    if (!shown?.next || !place || moreState === "busy") return;

    setMore({ at: place, state: "busy" });
    stretchOf({ ...query, after: shown.next }).then(
      (answer) => {
        // A strategy can have moved down the list since the rows above were
        // fetched, and would come a second time.
        setLoaded((now) => {
          if (now !== shown) return now;

          const have = new Set(now.items.map(({ id }) => id));
          return {
            key: now.key,
            items: [
              ...now.items,
              ...answer.items.filter(({ id }) => !have.has(id)),
            ],
            next: answer.next,
          };
        });
        setMore(undefined);
      },
      () => setMore({ at: place, state: "failed" }),
    );
  }

  const boardName = (id: string) =>
    boards.find((board) => board.id === id)?.name ?? id;

  return (
    <div aria-busy={!shown && !hasFailed}>
      <Toolbar query={query} current={current} boards={boards} show={show} />

      {hasFailed ? (
        <div className="mt-10 grid place-items-center py-16 text-center">
          <Frame className="max-w-lg p-8">
            <p className="font-display text-xl text-white">
              The strategies did not load
            </p>
            <p className="mt-2 text-lg">
              Something went wrong on the way. Try again in a moment.
            </p>
            <Button
              kind="secondary"
              className="mt-5"
              onClick={() => setTries(tries + 1)}
            >
              Try Again
            </Button>
          </Frame>
        </div>
      ) : !shown ? (
        <WaitingRows />
      ) : shown.items.length === 0 ? (
        <div className="mt-10 grid place-items-center py-16 text-center">
          <Frame className="max-w-lg p-8">
            <p className="font-display text-xl text-white">
              No strategies here yet
            </p>
            <p className="mt-2 text-lg">
              Nobody has shared a{" "}
              {query.board === "all" ? "" : `${boardName(query.board)} `}board
              {query.updates === "current" ? ` on ${current}` : " yet"}. Be the
              first.
            </p>
            <NewStrategy className="mt-5 inline-block" />
          </Frame>
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-3">
            {shown.items.map((strategy, at) => (
              <StrategyRow
                key={strategy.id}
                strategy={strategy}
                rank={query.sort === "top" ? at + 1 : undefined}
                board={boardName(strategy.board)}
                current={current}
                art={art}
                first={at < FIRST_ROWS}
              />
            ))}
          </div>
          {shown.next && (
            <div className="mt-8 flex flex-col items-center gap-3">
              <Button
                kind="secondary"
                disabled={moreState === "busy"}
                onClick={showMore}
              >
                {moreState === "busy" ? "Loading" : "Show More"}
              </Button>
              {moreState === "failed" && (
                <p role="status" className="text-base text-red-300">
                  The next ones did not load. Try again in a moment.
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
