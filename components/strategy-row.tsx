import Link from "next/link";
import { Artwork } from "@/components/artwork";
import { frameStyles } from "@/components/frame";
import { TimeAgo } from "@/components/time-ago";
import { UnitChips } from "@/components/unit-chips";
import { UnitStrip, UnitStrips } from "@/components/unit-strips";
import { VerifiedBadge } from "@/components/verified-badge";
import type { ListedStrategy } from "@/lib/strategy-list";

/** The pictures and names a row draws, by the ids a listed strategy has. */
export type RowArt = {
  units: Record<string, { name: string; strip: string; chip: string }>;
  specialists: Record<string, { name: string; face: string }>;
  /** How large the small picture of a board is. */
  thumb: { width: number; height: number };
};

/** How many of a strategy's units stand behind its row as slices of their art. */
const STRIPS = 3;

const TAG =
  "border px-1.5 py-0.5 font-display text-[0.6rem] tracking-wider uppercase";

type StrategyRowProps = {
  strategy: ListedStrategy;
  /** Its place in a list that has the best first. */
  rank?: number;
  /** The name of its board. */
  board: string;
  /** The game's update of the day. One saved in an older update says so quietly. */
  current: string;
  art: RowArt;
  /** Set on the rows a visitor sees first: their pictures are not waited with. */
  first?: boolean;
};

/**
 * A strategy in a list: its board in small, what it is called and how its
 * plan begins, whose it is, the specialists and units it is played with, and
 * its score. Its three main units stand behind it, and light up with the
 * frame and the title under the pointer.
 */
export function StrategyRow({
  strategy,
  rank,
  board,
  current,
  art,
  first = false,
}: StrategyRowProps) {
  const { id, title, firstLine, author, patch, score, createdAt } = strategy;
  const href = `/strategies/${id}`;
  const units = strategy.units.flatMap(({ unit, count, level }) => {
    const known = art.units[unit];
    return known ? { slug: unit, count, level, ...known } : [];
  });
  const faces = strategy.specialists.flatMap((specialist) => {
    const known = art.specialists[specialist];
    return known ? { id: specialist, ...known } : [];
  });

  return (
    <article
      className={`${frameStyles()} group overflow-hidden before:transition-colors before:duration-300 hover:before:bg-edge-bright`}
    >
      {/* Inside the frame's line, and cut at its corner as the frame is. */}
      <UnitStrips className="pointer-events-none absolute inset-y-px right-px hidden mask-l-from-55% mask-l-to-100% opacity-60 transition duration-300 [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_0.7rem),calc(100%_-_0.7rem)_100%,0_100%)] group-hover:opacity-100 md:flex">
        {units.slice(0, STRIPS).map(({ slug, strip }) => (
          <UnitStrip key={slug} className="bg-edge-bright/80">
            <Artwork
              src={strip}
              alt=""
              width={340}
              height={724}
              unoptimized
              className="size-full object-cover object-[50%_14%] transition duration-300 group-hover:scale-105"
            />
          </UnitStrip>
        ))}
      </UnitStrips>

      {/*
       * On a phone the picture, the title and the score share the first
       * line, and the rest runs under them at the row's full width. From
       * `md` up it is one line: rank, picture, words, score.
       */}
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2.5 p-3 md:flex md:items-stretch md:gap-5 md:pr-4">
        {rank !== undefined && (
          <p
            className={`hidden w-11 shrink-0 items-center justify-center font-display text-4xl md:flex ${
              rank <= STRIPS ? "text-ice" : "text-edge"
            }`}
          >
            <span className="sr-only">Number </span>
            {rank}
          </p>
        )}

        {/* The title beside it is the link a keyboard and a screen reader take. */}
        <Link
          href={href}
          prefetch={false}
          tabIndex={-1}
          aria-hidden="true"
          className="w-28 shrink-0 border border-edge/60 group-hover:border-edge-bright md:w-60 md:self-center"
        >
          <Artwork
            src={strategy.thumb}
            alt=""
            width={art.thumb.width}
            height={art.thumb.height}
            unoptimized
            boxed
            loading={first ? "eager" : "lazy"}
            className="block h-auto w-full"
          />
        </Link>

        <div className="contents md:flex md:min-w-0 md:flex-1 md:flex-col md:justify-center md:gap-2.5 md:pr-6">
          <div className="flex min-w-0 flex-col gap-2 md:gap-2.5">
            <p className="flex flex-wrap gap-1.5">
              {rank !== undefined && (
                <span
                  aria-hidden="true"
                  className={`${TAG} border-edge-bright/60 text-ice md:hidden`}
                >
                  #{rank}
                </span>
              )}
              <span className={`${TAG} border-edge text-text-dim`}>
                {board}
              </span>
              <span
                className={`${TAG} ${
                  patch === current
                    ? "border-edge text-text-dim"
                    : "border-edge/50 text-text-dim/60"
                }`}
              >
                {patch}
              </span>
            </p>
            <h2 className="font-display text-lg leading-tight md:text-2xl">
              <Link
                href={href}
                prefetch={false}
                className="text-white group-hover:text-sky"
              >
                {title}
              </Link>
            </h2>
          </div>

          {firstLine && (
            <p className="col-span-full line-clamp-2 max-w-2xl text-base text-text md:line-clamp-1 md:text-lg">
              {firstLine}
            </p>
          )}

          <div className="col-span-full flex flex-wrap items-center gap-x-5 gap-y-2 text-base">
            <p className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href={`/players/${author.username}`}
                prefetch={false}
                className="text-sky underline-offset-4 hover:underline"
              >
                {author.displayUsername}
              </Link>
              {author.verified && <VerifiedBadge />}
              <span className="text-text-dim">
                · <TimeAgo at={createdAt} />
              </span>
            </p>
            {faces.length > 0 && (
              <span className="flex gap-1">
                {faces.map(({ id: specialist, name, face }) => (
                  <span
                    key={specialist}
                    title={name}
                    className="block size-9 overflow-hidden border border-edge-bright/60"
                  >
                    <Artwork
                      src={face}
                      alt={name}
                      width={72}
                      height={72}
                      unoptimized
                      boxed
                      className="size-full object-cover"
                    />
                  </span>
                ))}
              </span>
            )}
            {units.length > 0 && <UnitChips units={units} />}
          </div>
        </div>

        <p className="col-start-3 row-start-1 flex shrink-0 flex-col items-center justify-center border border-edge/60 bg-void/80 px-2 py-2 backdrop-blur-sm md:self-center">
          <span className="sr-only">Score: </span>
          <span
            className={`min-w-10 text-center font-display text-lg tabular-nums ${
              score < 0 ? "text-red-300" : "text-white"
            }`}
          >
            {score}
          </span>
        </p>
      </div>
    </article>
  );
}
