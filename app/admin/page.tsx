import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminMessages } from "@/components/admin-messages";
import { AdminPlayers } from "@/components/admin-players";
import { AdminStrategies } from "@/components/admin-strategies";
import { AdminVerified } from "@/components/admin-verified";
import { frameStyles } from "@/components/ui/frame";
import { isFresh, isOwner } from "@/lib/accounts/owner-rule";
import { db } from "@/lib/server/db";
import { listMessages } from "@/lib/server/messages";
import { requireOwner } from "@/lib/server/owner";
import { currentUser } from "@/lib/server/session";
import { findStrategy } from "@/lib/server/strategies";
import { findPlayer, verifiedPlayers } from "@/lib/server/users";
import { boardNames } from "@/lib/strategies/row-art";
import { strategyIdIn } from "@/lib/strategies/rules";

/**
 * The page's name in the browser's tab, for its owner alone. Anyone else
 * gets the title the site itself has, and nothing that says what is here.
 */
export async function generateMetadata(): Promise<Metadata> {
  const owner = isOwner(await currentUser(), process.env.OWNER_EMAIL);

  return { ...(owner && { title: "Admin" }), robots: { index: false } };
}

const TABS = ["messages", "verified", "players", "strategies"] as const;

const one = (value: string | string[] | undefined) =>
  (typeof value === "string" && value.trim()) || undefined;

/** The address the site's emails go out from, without the name before it. */
function sender(): string {
  const from = process.env.EMAIL_FROM?.trim() ?? "";

  return /<([^>]+)>/.exec(from)?.[1] ?? (from || "the site's address");
}

/**
 * The owner's page: the messages from the contact box, who has the Verified
 * badge, and a player or a strategy found by name or address. Whether it is
 * the owner asking is settled before anything is read or drawn, and anyone
 * else gets the site's page for an address with nothing at it.
 */
async function Body({
  searchParams,
}: Pick<PageProps<"/admin">, "searchParams">) {
  const owner = await requireOwner();
  const query = await searchParams;

  const tab = TABS.find((name) => name === one(query.tab)) ?? "messages";
  const [messages, verified] = await Promise.all([
    listMessages(db),
    verifiedPlayers(db),
  ]);
  // Deleting an account or a strategy asks for a sign-in from the last day.
  const fresh = isFresh(owner.sessionCreatedAt, new Date());

  const name = tab === "players" ? one(query.name) : undefined;
  const found = name ? await findPlayer(db, name) : null;
  // The account's id stays here: the page only says whether it is the owner's.
  const player = found && {
    username: found.username,
    displayUsername: found.displayUsername,
    verified: found.verified,
    joinedAt: found.joinedAt,
    strategies: found.strategies,
    hidden: found.hidden,
    score: found.score,
    ways: found.ways,
    own: found.id === owner.id,
  };

  const address = tab === "strategies" ? one(query.strategy) : undefined;
  const id = strategyIdIn(address);
  const strategy = id ? await findStrategy(db, id) : null;

  const labels: Record<(typeof TABS)[number], string> = {
    messages: `Messages · ${messages.length}`,
    verified: `Verified Players · ${verified.length}`,
    players: "Players",
    strategies: "Strategies",
  };

  return (
    // The page is other players' names all over, so a click on it is left
    // out of the visit counts, which know nobody.
    <div className="ph-no-capture mx-auto max-w-4xl py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-3xl text-white">Admin</h1>
        <p className="text-base text-text-dim">Only you can see this page.</p>
      </div>

      <nav aria-label="Admin" className="mt-5 flex flex-wrap gap-1.5">
        {TABS.map((name) => (
          <Link
            key={name}
            href={name === "messages" ? "/admin" : `/admin?tab=${name}`}
            prefetch={false}
            aria-current={name === tab ? "page" : undefined}
            className={`${frameStyles({
              shape: "tab",
              tone: name === tab ? "active" : "raised",
            })} px-5 py-2 font-display text-sm ${
              name === tab ? "text-white" : "text-text-dim hover:text-white"
            }`}
          >
            {labels[name]}
          </Link>
        ))}
      </nav>

      <div className="mt-5">
        {tab === "messages" && (
          <AdminMessages messages={messages} from={sender()} />
        )}
        {tab === "verified" && <AdminVerified players={verified} />}
        {tab === "players" && (
          <AdminPlayers asked={name} player={player} fresh={fresh} />
        )}
        {tab === "strategies" && (
          <AdminStrategies
            asked={address}
            strategy={
              strategy && {
                ...strategy,
                boardName:
                  boardNames.find((board) => board.id === strategy.board)
                    ?.name ?? strategy.board,
              }
            }
            fresh={fresh}
          />
        )}
      </div>
    </div>
  );
}

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}
