"use client";

import { useSearchParams } from "next/navigation";
import {
  NewStrategyLink,
  PILL,
} from "@/components/strategies/new-strategy-link";
import { SortBy } from "@/components/strategies/sort-by";
import {
  Notice,
  StrategyRows,
  useStrategyRows,
  WaitingRows,
} from "@/components/strategies/strategy-rows";
import { frameStyles } from "@/components/ui/frame";
import { track } from "@/lib/site/analytics";
import type { RowArt } from "@/lib/strategies/list";
import {
  listQueryString,
  readListQuery,
  type ListQuery,
} from "@/lib/strategies/rules";

/** What the list is narrowed and sorted by. */
type View = Pick<ListQuery, "board" | "sort">;

/** A change to that, as a control hands it over: not yet checked. */
type Change = Partial<Record<keyof View, string>>;

type ToolbarProps = {
  query: View;
  /** The boards a strategy can be on, in the order they are offered. */
  boards: { id: string; name: string }[];
  show: (change: Change) => void;
};

/** The controls over the list: which board, which order. */
function Toolbar({ query, boards, show }: ToolbarProps) {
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

      <div className="ml-auto flex flex-wrap items-center gap-3">
        <SortBy sort={query.sort} onChange={(sort) => show({ sort })} />
        <NewStrategyLink />
      </div>
    </div>
  );
}

type StrategyListWaitingProps = Pick<ToolbarProps, "boards">;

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
 * The list of strategies, of every update, with the board and the order it is
 * narrowed and sorted by. Those are in the address, so a view of the list can
 * be linked to and the back button walks through the views. The rows come from
 * the browser, a page of them at a time.
 */
export function StrategyList({ boards, art }: StrategyListProps) {
  // Where Show More goes on from is the list's own business: an address
  // that names a place is read without it.
  const { board, sort } = readListQuery(useSearchParams());
  const query: View = { board, sort };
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
    track("strategies_filtered", { board: next.board, sort: next.sort });
  }

  const named = boards.find(({ id }) => id === board)?.name;

  return (
    <div aria-busy={!rows.shown && !rows.problem}>
      <Toolbar query={query} boards={boards} show={show} />
      <StrategyRows
        rows={rows}
        boards={boards}
        art={art}
        empty={
          <Notice title="No strategies here yet">
            <p className="mt-2 text-lg">
              Nobody has shared a {named ? `${named} ` : ""}board yet. Be the
              first.
            </p>
            <NewStrategyLink className="mt-5 inline-block" />
          </Notice>
        }
      />
    </div>
  );
}
