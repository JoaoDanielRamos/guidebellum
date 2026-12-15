import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { StepButton } from "@/components/ui/step-button";

type TimesTakenProps = {
  /** What is taken. */
  name: string;
  times: number;
  /** The most it can be taken. Left out where nothing stops it. */
  most?: number;
  onChange: (times: number) => void;
  /** How wide the count is. */
  className: string;
};

/**
 * How many times something the game offers again is taken, between a button
 * for one fewer and one for one more.
 */
export function TimesTaken({
  name,
  times,
  most,
  onChange,
  className,
}: TimesTakenProps) {
  return (
    <>
      <StepButton
        label={`One ${name} fewer`}
        disabled={times === 0}
        onClick={() => onChange(times - 1)}
      >
        <MinusIcon className="size-4" />
      </StepButton>
      <output
        aria-live="polite"
        className={`${className} text-center text-xl text-white tabular-nums`}
      >
        <span className="sr-only">{name} taken </span>
        {times}
        <span className="sr-only"> times</span>
      </output>
      <StepButton
        label={`One ${name} more`}
        disabled={times === most}
        onClick={() => onChange(times + 1)}
      >
        <PlusIcon className="size-4" />
      </StepButton>
    </>
  );
}
