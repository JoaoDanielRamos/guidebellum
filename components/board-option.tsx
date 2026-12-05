import { useId } from "react";
import { Artwork } from "@/components/artwork";
import { CheckIcon, GameIcon } from "@/components/icons";
import { Tooltip } from "@/components/tooltip";
import type { Side } from "@/lib/placement";

const ART = {
  /** A tech icon on the game's steel square. */
  tech: { tile: "bg-steel p-1", image: "object-contain" },
  /** An item, drawn with a ground of its own. */
  item: { tile: "bg-row p-0.5", image: "object-contain" },
  /** A drawing on a clear background. */
  glyph: {
    tile: "bg-linear-to-b from-signal to-signal-deep p-1",
    image: "object-contain",
  },
  /** A picture that fills its square. */
  picture: { tile: "bg-row-dim", image: "object-cover" },
};

/** What is picked is lit and ticked in its side's colour. */
const PICKED: Record<Side, { lit: string; tick: string }> = {
  yours: {
    lit: "aria-pressed:border-edge-bright aria-pressed:shadow-[0_0_0.5rem_rgb(136_176_236/0.7)]",
    tick: "bg-edge-bright text-void",
  },
  enemy: {
    lit: "aria-pressed:border-red-400 aria-pressed:shadow-[0_0_0.5rem_rgb(248_113_113/0.7)]",
    tick: "bg-red-400 text-void",
  },
};

type BoardOptionProps = {
  name: string;
  description: string;
  icon: string;
  art: keyof typeof ART;
  /** Whose it is, which colours it once it is picked. */
  side: Side;
  pressed: boolean;
  /** Set where the option cannot be added: no slot is free. */
  unavailable?: boolean;
  /** Set on an option that changes how far the unit reaches. */
  reaches?: boolean;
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
  tip,
  onToggle,
}: BoardOptionProps) {
  const { tile, image } = ART[art];
  const { lit, tick } = PICKED[side];
  const told = useId();

  return (
    <Tooltip title={name} content={description} placement={tip} focusable={false}>
      <button
        type="button"
        aria-label={name}
        aria-describedby={told}
        aria-pressed={pressed}
        aria-disabled={unavailable}
        onClick={unavailable ? undefined : onToggle}
        className={`group/option relative block size-9 border border-transparent transition-[border-color,box-shadow] hover:border-edge aria-disabled:cursor-not-allowed aria-disabled:hover:border-transparent ${lit} ${tile}`}
      >
        <Artwork
          src={icon}
          alt=""
          width={128}
          height={128}
          sizes="2.25rem"
          loading="eager"
          className={`size-full transition-opacity group-aria-disabled/option:opacity-30 ${image} ${
            pressed ? "" : "opacity-60 group-hover/option:opacity-100"
          }`}
        />
        {reaches && (
          <span className="absolute top-0 right-0 grid size-3.5 place-items-center bg-void/85 text-sky">
            <GameIcon src="/ui/range.png" className="size-3" />
          </span>
        )}
        {pressed && (
          <span
            className={`absolute right-0 bottom-0 grid size-3.5 place-items-center ${tick}`}
          >
            <CheckIcon className="size-2.5" />
          </span>
        )}
      </button>
      {/* The tooltip is for the eye. This tells a screen reader the same. */}
      <span id={told} hidden>
        {description}
      </span>
    </Tooltip>
  );
}
