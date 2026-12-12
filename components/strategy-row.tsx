import Link from "next/link";
import { Artwork } from "@/components/artwork";
import { Frame, frameStyles } from "@/components/frame";
import { VoteProblem, Voting } from "@/components/my-votes";
import { TimeAgo } from "@/components/time-ago";
import { UnitChips } from "@/components/unit-chips";
import { UnitStrip, UnitStrips } from "@/components/unit-strips";
import { VerifiedBadge } from "@/components/verified-badge";
import type { ListedStrategy, RowArt } from "@/lib/strategy-list";

/** How many of a strategy's units stand behind its row as slices of their art. */
const STRIPS = 3;

const TAG =
  "border px-1.5 py-0.5 font-display text-[0.6rem] tracking-wider uppercase";

type StrategyRowProps = {
  strategy: ListedStrategy;
  /** The name of its board. */
  board: string;
  /** The game's update of the day. One saved in an older update says so quietly. */
  current: string;
  art: RowArt;
  /** Set on the rows a visitor sees first: their pictures are not waited with. */
  first?: boolean;
};

/**
 * A strategy in a list: its board as a match shows one, what it is called
 * and how its plan begins, whose it is, the specialists and units it is
 * played with, and its score with the arrows to vote on it.
 *
 * A narrow card has the board across its top and the rest under it. One wide
 * enough is a row, with the board at its left edge, and then the strategy's
 * three main units stand behind it and light up with the frame and the title
 * under the pointer. Which it is goes by the card's own width.
 */
export function StrategyRow({
  strategy,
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
      className={`${frameStyles()} group @container/card flex flex-col overflow-hidden before:transition-colors before:duration-300 hover:before:bg-edge-bright`}
    >
      {/* Inside the frame's line, and cut at its corner as the frame is. */}
      <UnitStrips className="pointer-events-none absolute inset-y-px right-px hidden mask-l-from-55% mask-l-to-100% opacity-60 transition duration-300 [clip-path:polygon(0_0,100%_0,100%_calc(100%_-_0.7rem),calc(100%_-_0.7rem)_100%,0_100%)] group-hover:opacity-100 @6xl/card:flex">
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

      {/* All of it lies inside the frame's line, the board right up against it. */}
      <div className="relative m-px flex flex-1 flex-col @6xl/card:flex-row @6xl/card:items-center">
        {/*
         * The board, seen as the game's camera sees a match: from the
         * player's end and from above, with the far end of the enemy's side
         * out of the picture. Every card looks from the same place, whatever
         * its board and however many squads are on it. The measures are
         * shares of the picture's width, so the view is the same at any size.
         *
         * The title beside it is the link a keyboard and a screen reader take.
         */}
        <Link
          href={href}
          prefetch={false}
          tabIndex={-1}
          aria-hidden="true"
          className="@container block shrink-0 @6xl/card:w-[31.875rem] @6xl/card:self-start"
        >
          <span className="relative flex aspect-[510/234] items-center justify-center overflow-hidden perspective-[176.471cqw] perspective-origin-[50%_30%]">
            {/* The light the board rests on. */}
            <span className="absolute top-[27.451cqw] -left-[5.882cqw] h-[33.333cqw] w-[111.765cqw] bg-[radial-gradient(closest-side,rgb(56_105_177/0.45),rgb(56_105_177/0.1)_65%,transparent)]" />
            <Artwork
              src={strategy.thumb}
              alt=""
              width={art.thumb.width}
              height={art.thumb.height}
              unoptimized
              loading={first ? "eager" : "lazy"}
              className="relative h-[72.941cqw] w-[84.706cqw] max-w-none shrink-0 [transform:translateY(-8.941cqw)_rotateX(42deg)] transition duration-300 group-hover:brightness-125"
            />
          </span>
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-2.5 px-3 pt-2.5 pb-3 @6xl/card:max-w-[25.875rem] @6xl/card:py-0 @6xl/card:pr-0 @6xl/card:pl-6">
          <p className="flex flex-wrap gap-1.5">
            <span className={`${TAG} border-edge text-text-dim`}>{board}</span>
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
          <h2 className="line-clamp-2 font-display text-lg leading-[1.15] font-bold @6xl/card:text-2xl">
            <Link
              href={href}
              prefetch={false}
              className="text-white group-hover:text-sky"
            >
              {title}
            </Link>
          </h2>

          {firstLine && (
            <p className="line-clamp-2 text-base text-text @6xl/card:line-clamp-1 @6xl/card:text-lg">
              {firstLine}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-base">
            {/* On a narrow card the name has a line to itself. */}
            <p className="inline-flex w-full flex-wrap items-center gap-x-2 gap-y-1 @6xl/card:w-auto">
              <Link
                href={`/players/${author.displayUsername}`}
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
            {/*
             * The specialists and the units stand side by side, and go to
             * the next line together where the name leaves them no room.
             */}
            {faces.length + units.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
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
            )}
          </div>
          <VoteProblem id={id} />

          {/*
           * A plate with nothing showing through it. A narrow card has it on
           * a line of its own at the foot, and in a row it lies over the
           * units' art, in the corner the frame has cut.
           */}
          <div className="mt-auto self-end @6xl/card:absolute @6xl/card:right-5.5 @6xl/card:bottom-5">
            <Frame
              shape="button"
              className="px-2 py-1.25 @6xl/card:px-3 @6xl/card:py-1.75"
            >
              <Voting id={id} score={score} size="small" across />
            </Frame>
          </div>
        </div>
      </div>
    </article>
  );
}
