"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { NewStrategyLink } from "@/components/strategies/new-strategy-link";
import { SortBy } from "@/components/strategies/sort-by";
import {
  Notice,
  StrategyRows,
  useStrategyRows,
  WaitingRows,
} from "@/components/strategies/strategy-rows";
import { buttonStyles } from "@/components/ui/button";
import { authClient } from "@/lib/accounts/auth-client";
import { useSignedInHint } from "@/lib/accounts/signed-in-hint";
import { monthOf } from "@/lib/site/dates";
import { titled } from "@/lib/site/site";
import type { RowArt } from "@/lib/strategies/list";
import { listQueryString, readListQuery } from "@/lib/strategies/rules";

/** The name in an address of this page: what follows `/players/`. */
function namedIn(pathname: string): string {
  const part = pathname.split("/")[2] ?? "";

  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

type OwnerProps = {
  /** The page's player, in small letters. */
  username: string;
  children: ReactNode;
  /** What everyone else gets. */
  otherwise?: ReactNode;
};

function AskedOwner({ username, children, otherwise = null }: OwnerProps) {
  const { data } = authClient.useSession();

  return data?.user.username === username ? children : otherwise;
}

/**
 * Its children for the player whose page this is, and for nobody else. Who
 * is signed in is asked only of a browser that says somebody is.
 */
function ForOwner(props: OwnerProps) {
  return useSignedInHint() ? <AskedOwner {...props} /> : props.otherwise;
}

const NAME = "flex items-center gap-3 font-display text-3xl text-white";
const FACTS = "mt-1 text-lg text-text-dim";

/**
 * What stands where a player's page will be, in the page as it is first
 * sent: nothing is known of the address there, so the name and the rows
 * have their places held.
 */
export function PlayerStrategiesWaiting() {
  return (
    <div aria-busy="true">
      <h1 className={NAME}>
        <span className="sr-only">Player</span>&nbsp;
      </h1>
      <p className={FACTS}>&nbsp;</p>
      <div className="mt-6 flex items-center gap-3">
        <SortBy sort="new" />
      </div>
      <WaitingRows />
    </div>
  );
}

type PlayerStrategiesProps = {
  /** The name of the game's update of the day. */
  current: string;
  /** The boards a strategy can be on, for their names. */
  boards: { id: string; name: string }[];
  art: RowArt;
};

/**
 * A player's page: who they are, and their strategies as the list's rows,
 * the newest first. The name is read from the address in the browser, in
 * whatever capitals, and the address then takes the capitals the player
 * typed. Whoever the page belongs to is told so.
 */
export function PlayerStrategies({
  current,
  boards,
  art,
}: PlayerStrategiesProps) {
  const named = namedIn(usePathname());
  const username = named.toLowerCase();
  // Of what a list can be asked for, a player's page takes the order alone.
  const asked = readListQuery(
    new URLSearchParams({ sort: useSearchParams().get("sort") ?? "" }),
  );
  // Every board and every update: a player's page narrows by nothing.
  const rows = useStrategyRows(
    `${listQueryString({ ...asked, board: "all", updates: "all" })}&author=${encodeURIComponent(username)}`,
  );
  const player = rows.shown?.player;
  const name = player?.displayUsername;

  useEffect(() => {
    if (!name) return;

    document.title = titled(`${name}'s Mechabellum Strategies`);
    if (named !== name) {
      window.history.replaceState(
        null,
        "",
        `/players/${name}${window.location.search}`,
      );
    }
  }, [name, named]);

  if (rows.problem === "missing") {
    return (
      <>
        <h1 className="sr-only">Player</h1>
        <Notice title="No player by that name.">
          <Link
            href="/strategies"
            className={`${buttonStyles("secondary")} mt-5`}
          >
            See All Strategies
          </Link>
        </Notice>
      </>
    );
  }

  return (
    <div aria-busy={!rows.shown && !rows.problem}>
      <div className="flex flex-wrap items-center gap-5">
        <div>
          <h1 className={NAME}>
            {name ?? named}
            {player?.verified && <VerifiedBadge />}
          </h1>
          <p className={FACTS}>
            {player ? (
              <>
                Joined {monthOf(new Date(player.joinedAt))} ·{" "}
                {player.count === 0
                  ? "no strategies yet"
                  : `${player.count} ${player.count === 1 ? "strategy" : "strategies"} · score ${player.total} in all`}
              </>
            ) : (
              <>&nbsp;</>
            )}
          </p>
        </div>
        {player && (
          <ForOwner username={username}>
            <div className="ml-auto flex items-center gap-3">
              <span className="text-base text-text-dim">
                This is your page.
              </span>
              <Link
                href="/account"
                prefetch={false}
                className={buttonStyles("secondary")}
              >
                Account
              </Link>
            </div>
          </ForOwner>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <SortBy
          sort={asked.sort}
          onChange={(sort) => {
            const text = listQueryString({ ...asked, sort });

            window.history.pushState(
              null,
              "",
              text ? `?${text}` : window.location.pathname,
            );
          }}
        />
      </div>

      <StrategyRows
        rows={rows}
        current={current}
        boards={boards}
        art={art}
        empty={
          <ForOwner
            username={username}
            otherwise={
              <Notice title="No strategies yet">
                <p className="mt-2 text-lg">
                  {name} has not shared a strategy yet.
                </p>
              </Notice>
            }
          >
            <Notice title="No strategies yet">
              <p className="mt-2 text-lg">
                You have not shared a strategy yet. Lay a board out in the Board
                Planner and save it.
              </p>
              <NewStrategyLink className="mt-5 inline-block" />
            </Notice>
          </ForOwner>
        }
      />
    </div>
  );
}
