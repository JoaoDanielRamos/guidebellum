import { GameIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";

type HpTotalProps = {
  /** What the number is, in the game's words: "Initial HP". */
  label: string;
  value: number;
};

/** A starting HP in large numerals, lit as the wordmark is. */
export function HpTotal({ label, value }: HpTotalProps) {
  return (
    // Read out whole, label and number, when a pick changes it.
    <div aria-live="polite" aria-atomic="true">
      <p className="text-2xl font-semibold text-sky uppercase">{label}</p>
      <p className="mt-2.5 flex items-center gap-3.5 font-display text-6xl leading-none font-bold sm:text-[4.75rem]">
        <GameIcon src="/ui/hp.png" className="size-9 text-sky sm:size-11" />
        {/* Its letters are see-through, so what lights it on the way is the glow around them. */}
        <RunningNumber
          value={value}
          className="bg-linear-to-b from-white to-sky bg-clip-text text-transparent drop-shadow-[0_0_1.375rem_rgb(56_105_177/0.75)] data-run:drop-shadow-[0_0_1.75rem_rgb(168_200_253/0.95)]"
        />
      </p>
    </div>
  );
}
