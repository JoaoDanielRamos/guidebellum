import { Artwork } from "@/components/ui/artwork";
import {
  CheckIcon,
  CostIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import { StepButton } from "@/components/ui/step-button";

const ART = {
  /** A tech icon on the game's steel square. */
  tech: { tile: "bg-steel p-2", image: "object-contain" },
  /** A drawing on a clear background. */
  glyph: {
    tile: "bg-linear-to-b from-signal to-signal-deep p-2",
    image: "object-contain",
  },
  /** A picture that fills its square. */
  picture: { tile: "bg-row-dim", image: "object-cover" },
};

type LabOptionProps = {
  name: string;
  description: string;
  icon: string;
  art: keyof typeof ART;
  /** In supply. Zero is free. Left out for what is not bought with supply. */
  cost?: number;
  selected: boolean;
  /** Set where the option cannot be added: no slot is free, or what it builds on is missing. */
  unavailable?: boolean;
  onToggle: () => void;
  /**
   * For an option that can be taken more than once: how many times it is on
   * the unit. The option then carries a counter beside it.
   */
  copies?: number;
  onCopies?: (copies: number) => void;
};

/**
 * A tech, a card, an upgrade or a specialist that a click puts on the unit,
 * and a second click takes off.
 */
export function LabOption({
  name,
  description,
  icon,
  art,
  cost,
  selected,
  unavailable = false,
  onToggle,
  copies,
  onCopies,
}: LabOptionProps) {
  const { tile, image } = ART[art];

  return (
    // The counter sits beside the text where the option is wide enough for
    // both, and under it where it is not.
    <div
      className={`@container flex h-full flex-col border transition-colors ${
        selected
          ? "border-edge-bright bg-signal-deep"
          : `border-transparent bg-row ${unavailable ? "opacity-40" : "hover:border-edge"}`
      }`}
    >
      <div className="flex flex-1 flex-col items-stretch @sm:flex-row">
        <button
          type="button"
          aria-pressed={selected}
          aria-disabled={unavailable}
          onClick={unavailable ? undefined : onToggle}
          className="flex min-w-0 flex-1 items-stretch text-left aria-disabled:cursor-not-allowed"
        >
          <span className={`relative w-14 shrink-0 ${tile}`}>
            <Artwork
              src={icon}
              alt=""
              width={128}
              height={128}
              className={`aspect-square h-auto w-full ${image}`}
            />
            {selected && (
              <span className="absolute right-0 bottom-0 grid size-5 place-items-center bg-edge-bright text-void">
                <CheckIcon className="size-3.5" />
              </span>
            )}
          </span>

          <span className="min-w-0 flex-1 px-3 py-2">
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-xl leading-tight text-white">{name}</span>
              {cost !== undefined && (
                <span className="flex shrink-0 items-center gap-1 text-credit-soft">
                  {cost > 0 ? (
                    <>
                      <CostIcon className="size-4 self-center" />
                      <span className="sr-only">Cost:</span>
                      <RunningNumber value={cost} />
                    </>
                  ) : (
                    "Free"
                  )}
                </span>
              )}
            </span>
            <span className="mt-1 block text-base text-text">
              {description}
            </span>
          </span>
        </button>

        {copies !== undefined && (
          <div className="flex shrink-0 items-center gap-1.5 border-t border-edge/40 px-2 py-1.5 @sm:border-t-0 @sm:border-l @sm:py-0">
            <span className="mr-auto pl-1 text-base text-text-dim @sm:hidden">
              Times taken
            </span>
            <StepButton
              label={`One ${name} fewer`}
              disabled={copies === 0}
              onClick={() => onCopies?.(copies - 1)}
            >
              <MinusIcon className="size-4" />
            </StepButton>
            <output
              aria-live="polite"
              className="w-6 text-center text-xl text-white tabular-nums"
            >
              <span className="sr-only">{name} taken </span>
              {copies}
              <span className="sr-only"> times</span>
            </output>
            <StepButton
              label={`One ${name} more`}
              onClick={() => onCopies?.(copies + 1)}
            >
              <PlusIcon className="size-4" />
            </StepButton>
          </div>
        )}
      </div>
    </div>
  );
}
