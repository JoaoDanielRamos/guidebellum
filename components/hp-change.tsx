import { GameIcon } from "@/components/icons";

/** What a specialist or a lineup adds to the starting HP, or takes from it. */
export function HpChange({ value }: { value: number }) {
  const tone =
    value > 0 ? "text-sky" : value < 0 ? "text-credit-soft" : "text-text-dim";

  return (
    <p className={`flex items-center gap-1.5 ${tone}`}>
      <GameIcon src="/ui/hp.png" className="size-4" />
      {value === 0
        ? "No change to HP"
        : `${value > 0 ? "+" : "−"}${Math.abs(value)} HP`}
    </p>
  );
}
