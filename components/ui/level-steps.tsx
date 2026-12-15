import Image from "next/image";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { StepButton } from "@/components/ui/step-button";

export type LevelStepsProps = {
  level: number;
  /** The highest level there is. The lowest is 1. */
  highest: number;
  onChange: (level: number) => void;
};

/** The game's level badge between a button to lower it and one to raise it. */
export function LevelSteps({ level, highest, onChange }: LevelStepsProps) {
  return (
    <>
      <StepButton
        label="Lower level"
        disabled={level === 1}
        onClick={() => onChange(level - 1)}
      >
        <MinusIcon className="size-4" />
      </StepButton>
      <Image
        src={`/ui/level-${level}.png`}
        alt=""
        width={44}
        height={44}
        unoptimized
        className="size-9"
      />
      <output aria-live="polite" className="sr-only">
        Level {level}
      </output>
      <StepButton
        label="Raise level"
        disabled={level === highest}
        onClick={() => onChange(level + 1)}
      >
        <PlusIcon className="size-4" />
      </StepButton>
    </>
  );
}
