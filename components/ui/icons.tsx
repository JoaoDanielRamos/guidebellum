import Image from "next/image";
import type { Stat } from "@/lib/game/stats";

type IconProps = {
  className?: string;
};

/** The supply emblem the game shows next to every cost. */
export function CostIcon({ className }: IconProps) {
  return (
    <Image
      src="/ui/cost.png"
      alt=""
      width={48}
      height={48}
      unoptimized
      className={className}
    />
  );
}

/**
 * One of the game's white icons, drawn in the current text colour. The game
 * tints these sprites wherever it uses them; masking with the file does the
 * same here, so the colour stays a design token.
 */
export function GameIcon({ src, className = "" }: IconProps & { src: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ maskImage: `url(${src})` }}
      className={`inline-block shrink-0 bg-current mask-contain mask-center mask-no-repeat ${className}`}
    />
  );
}

/** A stat's icon: the supply emblem for cost, the game's tinted sprite for the rest. */
export function StatIcon({ stat, className }: IconProps & { stat: Stat }) {
  return stat.key === "cost" ? (
    <CostIcon className={className} />
  ) : (
    <GameIcon src={stat.icon} className={className} />
  );
}

export function ChevronsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="miter"
        d="m11 4-7 8 7 8m9-16-7 8 7 8"
      />
    </svg>
  );
}

/** Two chevrons pointing up: a level gained. */
export function LevelUpIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="miter"
        d="m4 13 8-7 8 7M4 20l8-7 8 7"
      />
    </svg>
  );
}

/** A burst: a unit destroyed. */
export function BurstIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="m12 2 2.2 6.1L20.5 5l-3.1 6.3L23 12l-5.6 1.7 3.1 6.3-6.3-3.1L12 22l-2.2-5.1-6.3 3.1 3.1-6.3L1 12l5.6-1.7L3.5 5l6.3 3.1z"
      />
    </svg>
  );
}

export function MinusIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="none" stroke="currentColor" strokeWidth="3" d="M4 12h16" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        d="M4 12h16M12 4v16"
      />
    </svg>
  );
}

/** Two arrows that pass each other: one thing takes the place of another. */
export function SwapIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        d="M3 8h17m-5-5 5 5-5 5M21 16H4m5-5-5 5 5 5"
      />
    </svg>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        d="m5 9 7 7 7-7"
      />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        d="m4 12.5 5.5 5.5L20 6.5"
      />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        d="m5 5 14 14m0-14L5 19"
      />
    </svg>
  );
}

/** A full arrowhead pointing up, or down: a vote for, or against. */
export function VoteIcon({
  className,
  down = false,
}: IconProps & { down?: boolean }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={className}>
      <path fill="currentColor" d={down ? "M6 10 1 3h10z" : "M6 2 11 9H1z"} />
    </svg>
  );
}

/**
 * A chevron up over a chevron down, each in a colour of its own: part of a
 * change went one way and part the other. `up` and `down` are text colours.
 */
export function UpDownIcon({
  className,
  up,
  down,
}: IconProps & { up: string; down: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="2.5">
        <path className={up} d="m4 10.5 8-7 8 7" />
        <path className={down} d="m4 13.5 8 7 8-7" />
      </g>
    </svg>
  );
}

/**
 * Bars running from long to short beside a downward arrow: highest first.
 * Flipped top to bottom it reads as lowest first.
 */
export function SortIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="miter"
        d="M6 3.5V20m-4-4.5L6 20l4-4.5M13 6h9m-9 6h6.5M13 18h4"
      />
    </svg>
  );
}

/** A speaker with sound coming out of it. */
export function SoundOnIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="currentColor" d="M2 9h4.5L12 4.5v15L6.5 15H2z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="miter"
        d="m15 8.5 2.5 3.5-2.5 3.5m3.5-10 4 6.5-4 6.5"
      />
    </svg>
  );
}

/** The same speaker, crossed out. */
export function SoundOffIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="currentColor" d="M2 9h4.5L12 4.5v15L6.5 15H2z" />
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        d="m15.5 8.5 7 7m0-7-7 7"
      />
    </svg>
  );
}
