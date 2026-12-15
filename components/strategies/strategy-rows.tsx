"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MyVotes } from "@/components/strategies/my-votes";
import { StrategyRow } from "@/components/strategies/strategy-row";
import { Button } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import type { ListAnswer, RowArt } from "@/lib/strategies/list";

/** How many rows have their pictures fetched at once: the ones seen first. */
const FIRST_ROWS = 4;

/** How many rows stand in for a list that is on its way. */
const WAITING_ROWS = 4;

/**
 * How the cards of a list stand, by the list's own width. One wide enough
 * has a row for each. A narrower one has them one under the other, and two
 * abreast where there is room, so that a card which is not a row is never
 * much wider than a phone.
 */
const ROWS = "grid gap-3 @2xl:grid-cols-2 @6xl:grid-cols-1";

/**
 * A stretch of a list, by what is asked of the server for it, or nothing
 * where the server knows no such list. Any other refusal is thrown.
 */
async function stretchOf(search: string): Promise<ListAnswer | undefined> {
  const answer = await fetch(`/api/strategies${search && `?${search}`}`);
  if (answer.status === 404) return undefined;
  if (!answer.ok) throw new Error(`The list answered ${answer.status}.`);

  return answer.json();
}

/** What has come of a list, and what was asked for it. */
type Loaded = ListAnswer & { key: string };

/** A list as a page holds it: what has come, what went wrong, what comes next. */
export type Rows = {
  /** The stretches that have come, as one, once the first has. */
  shown?: Loaded;
  /** The server could not say, or said there is no such list. */
  problem?: "failed" | "missing";
  retry: () => void;
  /** How Show More is doing, once it was pressed. */
  more?: "busy" | "failed";
  showMore: () => void;
};

/**
 * The rows of a list of strategies, fetched in the browser a page at a time.
 * `search` is what the first stretch is asked for, as the list's API reads
 * it: a change of it is another list.
 */
export function useStrategyRows(search: string): Rows {
  const [loaded, setLoaded] = useState<Loaded>();
  /** The list that did not come, which try at it that was, and why. */
  const [failed, setFailed] = useState<{
    key: string;
    tries: number;
    problem: "failed" | "missing";
  }>();
  const [tries, setTries] = useState(0);
  /** The place Show More is fetching from, or the one it could not fetch. */
  const [more, setMore] = useState<{ at: string; state: "busy" | "failed" }>();

  useEffect(() => {
    let left = false;
    const fail = (problem: "failed" | "missing") => {
      if (!left) setFailed({ key: search, tries, problem });
    };

    stretchOf(search).then(
      (answer) => {
        if (!answer) fail("missing");
        else if (!left) setLoaded({ ...answer, key: search });
      },
      () => fail("failed"),
    );

    return () => {
      left = true;
    };
  }, [search, tries]);

  const shown = loaded?.key === search ? loaded : undefined;
  const problem =
    !shown && failed?.key === search && failed.tries === tries
      ? failed.problem
      : undefined;
  const place = shown?.next ? `${search}#${shown.next}` : undefined;

  function showMore() {
    if (!shown?.next || !place || (more?.at === place && more.state === "busy"))
      return;

    const after = `after=${encodeURIComponent(shown.next)}`;
    setMore({ at: place, state: "busy" });
    stretchOf(search ? `${search}&${after}` : after).then(
      (answer) => {
        // A strategy can have moved down the list since the rows above were
        // fetched, and would come a second time.
        setLoaded((now) => {
          if (now !== shown) return now;

          const have = new Set(now.items.map(({ id }) => id));
          return {
            ...now,
            items: [
              ...now.items,
              ...(answer?.items ?? []).filter(({ id }) => !have.has(id)),
            ],
            next: answer?.next,
          };
        });
        setMore(undefined);
      },
      () => setMore({ at: place, state: "failed" }),
    );
  }

  return {
    shown,
    problem,
    retry: () => setTries(tries + 1),
    more: more && more.at === place ? more.state : undefined,
    showMore,
  };
}

/** Rows that hold the place of a list on its way, with a light crossing them. */
export function WaitingRows() {
  return (
    <div className="@container mt-6" aria-hidden="true">
      <div className={ROWS}>
        {Array.from({ length: WAITING_ROWS }, (_, at) => (
          // About as tall as a card of this width: the board over the rest
          // where it is narrow, and a row where it is wide.
          <div key={at} className="@container">
            <Frame className="h-[calc(45.9cqw+15rem)] @6xl:h-59">
              <div className="absolute inset-px bg-linear-105 from-transparent from-35% via-edge-bright/10 to-transparent to-65% bg-size-[300%_100%] motion-safe:animate-sweep" />
            </Frame>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A few words in a panel, where a list has no rows to show. */
export function Notice({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mt-10 grid place-items-center py-16 text-center">
      <Frame className="max-w-lg p-8">
        <p className="font-display text-xl text-white">{title}</p>
        {children}
      </Frame>
    </div>
  );
}

type StrategyRowsProps = {
  rows: Rows;
  /** The name of the game's update of the day. */
  current: string;
  /** The boards a strategy can be on, for their names. */
  boards: { id: string; name: string }[];
  art: RowArt;
  /** What stands in the rows' place where the list has none. */
  empty: ReactNode;
};

/**
 * What a list of strategies shows under its controls: its rows with Show
 * More, rows that wait while they are fetched, or a few words where there
 * are none or they did not come. The rows carry the visitor's own votes. A page whose list can be one the server
 * does not know says so itself, in place of all this.
 */
export function StrategyRows({
  rows,
  current,
  boards,
  art,
  empty,
}: StrategyRowsProps) {
  const { shown, problem, more } = rows;

  if (problem) {
    return (
      <Notice title="The strategies did not load">
        <p className="mt-2 text-lg">
          Something went wrong on the way. Try again in a moment.
        </p>
        <Button kind="secondary" className="mt-5" onClick={rows.retry}>
          Try Again
        </Button>
      </Notice>
    );
  }
  if (!shown) return <WaitingRows />;
  if (shown.items.length === 0) return empty;

  return (
    <MyVotes ids={shown.items.map(({ id }) => id)}>
      <div className="@container mt-6">
        <div className={ROWS}>
          {shown.items.map((strategy, at) => (
            <StrategyRow
              key={strategy.id}
              strategy={strategy}
              board={
                boards.find(({ id }) => id === strategy.board)?.name ??
                strategy.board
              }
              current={current}
              art={art}
              first={at < FIRST_ROWS}
            />
          ))}
        </div>
      </div>
      {shown.next && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <Button
            kind="secondary"
            disabled={more === "busy"}
            onClick={rows.showMore}
          >
            {more === "busy" ? "Loading" : "Show More"}
          </Button>
          {more === "failed" && (
            <p role="status" className="text-base text-red-300">
              The next ones did not load. Try again in a moment.
            </p>
          )}
        </div>
      )}
    </MyVotes>
  );
}
