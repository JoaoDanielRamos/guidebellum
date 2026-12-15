import { VoteIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import type { Vote } from "@/lib/strategies/rules";

type VoteControlProps = {
  /** The strategy's score, or nothing while it is not known yet. */
  score?: number;
  /** The visitor's own vote on it. */
  mine: Vote;
  size: "small" | "large";
  /** Set where the arrows stand beside the score, not over and under it. */
  across?: boolean;
  /**
   * Why the visitor cannot vote here. It shuts the arrows, which stay within
   * reach of a keyboard, and is their tip.
   */
  disabled?: string;
  /** The vote the visitor now wants. A lit arrow pressed again takes it back. */
  onVote: (value: Vote) => void;
};

const ARROW = "grid shrink-0 place-items-center border transition-colors";
const SHUT = "cursor-default border-edge/60 text-sky/70";

/**
 * A strategy's score between an arrow up and an arrow down. The arrow the
 * visitor voted with is lit, and the score runs to its new value when a
 * vote moves it.
 */
export function VoteControl({
  score,
  mine,
  size,
  across = false,
  disabled,
  onVote,
}: VoteControlProps) {
  const box = size === "large" ? "size-10" : "size-8";
  const up =
    mine === 1
      ? "border-edge-bright bg-signal text-white"
      : disabled
        ? SHUT
        : "border-edge text-sky hover:border-edge-bright hover:text-white";
  const down =
    mine === -1
      ? "border-red-400 bg-red-900/70 text-white"
      : disabled
        ? SHUT
        : "border-edge text-sky hover:border-red-400 hover:text-red-200";

  return (
    <div
      role="group"
      aria-label="Vote"
      className={`flex items-center ${across ? "gap-2" : "flex-col gap-1"} ${
        disabled ? "opacity-60" : ""
      }`}
    >
      <button
        type="button"
        aria-label="Vote up"
        aria-pressed={mine === 1}
        aria-disabled={Boolean(disabled)}
        title={disabled}
        onClick={disabled ? undefined : () => onVote(mine === 1 ? 0 : 1)}
        className={`${ARROW} ${box} ${up}`}
      >
        <VoteIcon className="size-3.5" />
      </button>
      <p
        className={`text-center font-display tabular-nums ${
          across ? "min-w-8 font-bold" : "min-w-10"
        } ${size === "large" ? "text-2xl" : "text-lg"} ${
          score !== undefined && score < 0 ? "text-red-300" : "text-white"
        }`}
      >
        <span className="sr-only">Score: </span>
        {score === undefined ? (
          <span aria-hidden="true">–</span>
        ) : (
          <RunningNumber value={score} />
        )}
      </p>
      <button
        type="button"
        aria-label="Vote down"
        aria-pressed={mine === -1}
        aria-disabled={Boolean(disabled)}
        title={disabled}
        onClick={disabled ? undefined : () => onVote(mine === -1 ? 0 : -1)}
        className={`${ARROW} ${box} ${down}`}
      >
        <VoteIcon down className="size-3.5" />
      </button>
    </div>
  );
}
