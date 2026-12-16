import { LevelSteps, type LevelStepsProps } from "@/components/ui/level-steps";

type LevelStepperProps = LevelStepsProps & { className?: string };

/** The level of a unit on a line of its own, with the buttons to change it. */
export function LevelStepper({
  level,
  highest,
  onChange,
  className = "",
}: LevelStepperProps) {
  return (
    <div
      className={`flex items-center justify-between bg-panel py-1 pr-1.5 pl-4 ${className}`}
    >
      <p className="text-2xl font-semibold uppercase text-sky">Level</p>
      <div className="flex items-center gap-2">
        <LevelSteps level={level} highest={highest} onChange={onChange} />
      </div>
    </div>
  );
}
