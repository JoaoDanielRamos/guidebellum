import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { BoardStage } from "@/components/board/board-stage";
import type { SquadNote } from "@/components/board/name-tag";
import { HpChange } from "@/components/openings/hp-change";
import { SpecialistCards } from "@/components/openings/specialist-card";
import { MyVotes } from "@/components/strategies/my-votes";
import { RecommendedCards } from "@/components/strategies/recommended-cards";
import {
  StrategyActions,
  StrategyVote,
} from "@/components/strategies/strategy-actions";
import { StrategyArmies } from "@/components/strategies/strategy-armies";
import { Artwork } from "@/components/ui/artwork";
import { Frame } from "@/components/ui/frame";
import { TimeAgo } from "@/components/ui/time-ago";
import { buildings, catalog, yourPlanLineups } from "@/lib/board/boards";
import { sideOf, squadKey, standing } from "@/lib/board/placement";
import { pictureAddress } from "@/lib/board/preview";
import { items } from "@/lib/game/items";
import { db } from "@/lib/server/db";
import { getStrategyPage, type Author } from "@/lib/server/strategies";
import { SHARED } from "@/lib/site/site";
import { strategyTag } from "@/lib/strategies/cache-tags";
import { strategyPartsOf } from "@/lib/strategies/data";
import { isStrategyId } from "@/lib/strategies/rules";

type Props = PageProps<"/strategies/[id]">;

// A strategy's page is made the first time someone asks for it and kept
// from then on, until its strategy changes. Nothing on it is worked out for
// one visitor: the score and what the author alone can do come to the
// browser afterwards.
export const ensureStatic = "navigation";

/**
 * No strategy is known when the site is built, and a page that is kept needs
 * one address to be built with. This one is no strategy's id, so it is built
 * as the page that says so, without a question to the database.
 */
export function generateStaticParams() {
  return [{ id: "none" }];
}

/**
 * A strategy as its page shows it, kept until the strategy changes. A copy's
 * page names the strategy it came from, so it is made again when that one
 * changes too.
 */
async function strategyOf(id: string) {
  "use cache";
  cacheLife("max");
  cacheTag(strategyTag(id));

  const strategy = await getStrategyPage(db, id);
  if (strategy?.basedOn) cacheTag(strategyTag(strategy.basedOn.id));

  return strategy;
}

/** The strategy at an address with what its board holds, if there is one to show. */
async function shownAt(id: string) {
  if (!isStrategyId(id)) return undefined;

  const strategy = await strategyOf(id);
  const parts = strategy && strategyPartsOf(strategy.code);

  return strategy && parts ? { strategy, parts } : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shown = await shownAt(id);
  if (!shown) return {};

  const { strategy, parts } = shown;
  const by = strategy.author.displayUsername;
  const title = `${strategy.title} by ${by}`;
  const description = `A Mechabellum strategy for the ${parts.layout.on.name} board by ${by}: where every squad stands, with its tech and its items.`;

  return {
    title,
    description,
    openGraph: {
      ...SHARED,
      url: "./",
      title,
      description,
      images: [
        {
          url: pictureAddress(strategy.code),
          width: 1200,
          height: 630,
          alt: `The board of ${title}, a Mechabellum strategy on ${SHARED.siteName}.`,
        },
      ],
    },
  };
}

// The id is read inside Suspense so every link to a strategy shares one
// prefetched shell and only the strategy itself depends on the address.
export default function StrategyPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60rem]" aria-busy="true" />}>
      <StrategyById params={params} />
    </Suspense>
  );
}

const LABEL = "font-display text-xs tracking-[0.12em] text-sky uppercase";
const TAG =
  "border border-edge px-1.5 py-0.5 font-display text-[0.6rem] tracking-wider text-text-dim uppercase";
const LINK = "text-sky underline-offset-4 hover:underline";

/** A player's name as a link to their page, with the badge of one who is verified. */
function Byline({ author }: { author: Author }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <Link
        href={`/players/${author.displayUsername}`}
        prefetch={false}
        className={LINK}
      >
        {author.displayUsername}
      </Link>
      {author.verified && <VerifiedBadge />}
    </span>
  );
}

async function StrategyById({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const shown = await shownAt(id);
  if (!shown) notFound();

  const { strategy, parts } = shown;
  const { layout } = parts;
  const board = layout.on;
  const edited = strategy.updatedAt !== strategy.createdAt;

  // The stage is handed as much of a unit as it draws, and no more.
  const unitsBySlug = new Map(
    layout.squads.flatMap(({ unit: slug }) => {
      const unit = catalog.units.get(slug);
      if (!unit) return [];

      const { name, thumbnail, formation } = unit;
      return [[slug, { slug, name, thumbnail, formation }] as const];
    }),
  );
  // What each squad's name tag adds: its unit's tech and the item it carries,
  // each with its picture.
  const notes: Record<string, SquadNote> = {};
  for (const squad of layout.squads) {
    const unit = catalog.units.get(squad.unit);
    const kit = layout.armies[sideOf(layout.at, squad)].kits[squad.unit];
    const techs = (kit?.techs ?? []).flatMap((id) => {
      const tech = unit?.techs.find((one) => one.id === id);
      return tech ? [{ name: tech.name, icon: tech.icon }] : [];
    });
    const carried = items.find((one) => one.id === squad.item);
    const item = carried && { name: carried.name, icon: carried.icon };

    if (techs.length > 0 || item) notes[squadKey(squad)] = { techs, item };
  }
  // An enemy's side that was left alone is drawn empty, its buildings too.
  const stood = standing(layout.at, layout.built, buildings).filter(
    ({ side }) => side === "yours" || parts.enemy !== null,
  );
  const lineups = yourPlanLineups.filter((lineup) =>
    parts.lineups.includes(lineup.id),
  );

  return (
    <article className="py-2">
      <nav aria-label="Breadcrumb" className="text-base text-text-dim">
        <Link href="/strategies" className={LINK}>
          Strategies
        </Link>{" "}
        <span aria-hidden="true" className="mx-1">
          ›
        </span>{" "}
        {board.name}
      </nav>

      <header className="mt-2 flex flex-wrap items-end gap-6">
        {/* How the visitor voted, and whether this is theirs, for both ends of the line. */}
        <MyVotes ids={[strategy.id]}>
          <StrategyVote id={strategy.id} />
          <div className="min-w-0 flex-1 basis-80">
            <h1 className="mt-2 font-display text-3xl leading-tight break-words text-white lg:text-4xl">
              {strategy.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-lg">
              <Byline author={strategy.author} />
              <span className="text-text-dim">
                · {edited ? "Edited" : "Published"}{" "}
                <TimeAgo at={strategy.updatedAt} />
              </span>
              <span className={TAG}>{board.name}</span>
              <span className={TAG}>Saved on {strategy.gameUpdate}</span>
            </div>
          </div>
          <StrategyActions
            // Whatever it had open belongs to the strategy it was opened on.
            key={strategy.id}
            id={strategy.id}
            code={strategy.code}
            title={strategy.title}
            description={strategy.description}
            yourPlan={layout.yourPlan}
            board={{
              id: board.id,
              name: board.name,
              squads: layout.squads.length,
              enemySquads:
                parts.enemy?.units.reduce((sum, { count }) => sum + count, 0) ??
                0,
              gameUpdate: strategy.gameUpdate,
            }}
          />
        </MyVotes>
      </header>

      <div className="@container mx-auto mt-6 max-w-5xl">
        <div className="mx-auto w-fit max-w-full">
          <div className="relative">
            {/*
             * The light around each half, 30 of the board's 62 rows. It lies
             * behind the part that scrolls, which would cut it off.
             */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%*30/62)] shadow-[0_0_4rem_rgb(251_44_54/0.14)]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(100%*30/62)] shadow-[0_0_4rem_rgb(56_105_177/0.3)]"
            />
            <div className="relative overflow-x-auto">
              <BoardStage
                readOnly
                seat={layout.at}
                squads={layout.squads}
                unitsBySlug={unitsBySlug}
                buildings={stood}
                notes={notes}
              />
            </div>
          </div>
          <p className="mt-2 text-base text-text-dim">
            Point at a squad for its name, level, tech and item.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0">
          {strategy.description && (
            <section>
              <h2 className={LABEL}>The Plan</h2>
              {/* As the author typed it: text, with its line breaks kept. */}
              <div className="mt-3 max-w-3xl space-y-3">
                {strategy.description
                  .split(/(?:\r?\n){2,}/)
                  .map((paragraph, index) => (
                    <p
                      key={index}
                      className="text-xl leading-relaxed break-words whitespace-pre-line text-text"
                    >
                      {paragraph}
                    </p>
                  ))}
              </div>
            </section>
          )}
          {strategy.basedOn && (
            <p className="mt-6 text-lg text-text-dim first:mt-0">
              Based on{" "}
              <Link
                href={`/strategies/${strategy.basedOn.id}`}
                prefetch={false}
                className={LINK}
              >
                {strategy.basedOn.title}
              </Link>{" "}
              by <Byline author={strategy.basedOn.author} />
            </p>
          )}
          {parts.specialists.length > 0 && (
            <section className="mt-10 first:mt-0">
              <h2 className={LABEL}>Recommended Specialists</h2>
              <div className="mt-4">
                <SpecialistCards ids={parts.specialists} />
              </div>
            </section>
          )}
          {lineups.length > 0 && (
            <section className="mt-8 first:mt-0">
              <h2 className={LABEL}>Recommended Starting Lineups</h2>
              <ul className="mt-4 flex flex-wrap gap-x-10 gap-y-4">
                {lineups.map(({ id: lineup, name, hp, squads }) => (
                  <li key={lineup} className="flex flex-col gap-1.5">
                    <span className="sr-only">{name}</span>
                    <span aria-hidden="true" className="flex gap-1.5">
                      {squads.map(({ unit, thumbnail, count }) => (
                        <span key={unit} title={unit} className="relative">
                          <Artwork
                            src={thumbnail}
                            alt=""
                            width={174}
                            height={174}
                            unoptimized
                            boxed
                            className="size-14 border border-edge object-cover"
                          />
                          <span className="absolute right-0 bottom-0 bg-void/85 px-1 font-display text-[0.55rem] text-white">
                            {count}×
                          </span>
                        </span>
                      ))}
                    </span>
                    <HpChange value={hp} className="text-sm" />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="mt-10 first:mt-0 empty:hidden">
            <RecommendedCards recommended={parts.recommended} />
          </div>
        </div>

        <Frame className="self-start p-5">
          <StrategyArmies parts={parts} />
        </Frame>
      </div>
    </article>
  );
}
