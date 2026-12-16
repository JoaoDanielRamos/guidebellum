import { useId } from "react";
import { Artwork } from "@/components/ui/artwork";
import { ICON_GROUND, type IconKind } from "@/components/ui/icon-ground";
import { CheckIcon, GameIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import type { Side } from "@/lib/board/layout";

/** The room around each kind of icon. */
const ROOM: Record<IconKind, string> = {
  tech: "p-1",
  item: "p-0.5",
  glyph: "p-1",
  picture: "",
};

/** What is picked is lit and ticked in its side's colour. */
export const PICKED: Record<Side, { lit: string; tick: string }> = {
  yours: {
    lit: "border-edge-bright shadow-[0_0_0.5rem_rgb(136_176_236/0.7)]",
    tick: "bg-edge-bright text-void",
  },
  enemy: {
    lit: "border-red-400 shadow-[0_0_0.5rem_rgb(248_113_113/0.7)]",
    tick: "bg-red-400 text-void",
  },
};

type TickProps = {
  side: Side;
  /** Set on a picture that is larger than an option's square. */
  large?: boolean;
};

/** The mark in the corner of what is picked. */
export function Tick({ side, large = false }: TickProps) {
  return (
    <span
      className={`absolute right-0 bottom-0 grid place-items-center ${
        large ? "size-4" : "size-3.5"
      } ${PICKED[side].tick}`}
    >
      <CheckIcon className={large ? "size-3" : "size-2.5"} />
    </span>
  );
}

type OptionSquareProps = {
  icon: string;
  art: IconKind;
  /** Whose it is, which colours it once it is picked. */
  side: Side;
  picked: boolean;
  /** Set where the option cannot be added. */
  unavailable?: boolean;
  /** Set on an option that changes how far the unit reaches. */
  reaches?: boolean;
  /** Set to send the picture's own file, with no resized copy made of it. */
  asIs?: boolean;
  /** How large it is. */
  className?: string;
};

/**
 * The square itself, with no button of its own: the picture on its ground,
 * lit and ticked once picked. It answers to the pointer over the button it is
 * in, which is marked `group/option`.
 */
export function OptionSquare({
  icon,
  art,
  side,
  picked,
  unavailable = false,
  reaches = false,
  asIs = false,
  className = "size-9",
}: OptionSquareProps) {
  const { ground, image } = ICON_GROUND[art];

  return (
    <span
      className={`relative block shrink-0 border transition-[border-color,box-shadow] ${
        picked
          ? PICKED[side].lit
          : unavailable
            ? "border-transparent"
            : "border-transparent group-hover/option:border-edge"
      } ${ground} ${ROOM[art]} ${className}`}
    >
      <Artwork
        src={icon}
        alt=""
        width={128}
        height={128}
        sizes="2.25rem"
        loading="eager"
        unoptimized={asIs}
        className={`size-full transition-opacity ${image} ${
          unavailable
            ? "opacity-30"
            : picked
              ? ""
              : "opacity-60 group-hover/option:opacity-100"
        }`}
      />
      {reaches && (
        <span className="absolute top-0 right-0 grid size-3.5 place-items-center bg-void/85 text-sky">
          <GameIcon src="/ui/range.png" className="size-3" />
        </span>
      )}
      {picked && <Tick side={side} />}
    </span>
  );
}

type BoardOptionProps = {
  name: string;
  description: string;
  icon: string;
  art: IconKind;
  /** Whose it is, which colours it once it is picked. */
  side: Side;
  pressed: boolean;
  /** Set where the option cannot be added: no slot is free. */
  unavailable?: boolean;
  /** Set on an option that changes how far the unit reaches. */
  reaches?: boolean;
  /** Set to send the picture's own file, with no resized copy made of it. */
  asIs?: boolean;
  /** Where its tooltip opens: above the block it is in, or below it. */
  tip: "over" | "under";
  onToggle: () => void;
};

/**
 * A tech, an item, a card or an upgrade as a small square on the board
 * planner: a click puts it on and a second click takes it off. Its name and
 * what it does are in its tooltip.
 */
export function BoardOption({
  name,
  description,
  icon,
  art,
  side,
  pressed,
  unavailable = false,
  reaches = false,
  asIs = false,
  tip,
  onToggle,
}: BoardOptionProps) {
  const told = useId();

  return (
    <Tooltip
      title={name}
      content={description}
      placement={tip}
      focusable={false}
    >
      <button
        type="button"
        aria-label={name}
        aria-describedby={told}
        aria-pressed={pressed}
        aria-disabled={unavailable}
        onClick={unavailable ? undefined : onToggle}
        className="group/option block aria-disabled:cursor-not-allowed"
      >
        <OptionSquare
          icon={icon}
          art={art}
          side={side}
          picked={pressed}
          unavailable={unavailable}
          reaches={reaches}
          asIs={asIs}
        />
      </button>
      {/* The tooltip is for the eye. This tells a screen reader the same. */}
      <span id={told} hidden>
        {description}
      </span>
    </Tooltip>
  );
}
