import { GameIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";

/** The colour of a change to the HP: one for more, one for less, one for none. */
export function hpTone(value: number): string {
  return value > 0
    ? "text-sky"
    : value < 0
      ? "text-credit-soft"
      : "text-text-dim";
}

/** A change with its sign, as in "+300" and "−300". */
export function signed(value: number): string {
  return value === 0 ? "0" : `${value > 0 ? "+" : "−"}${Math.abs(value)}`;
}

/** What a specialist or a lineup does to the starting HP, in words. */
export function hpText(value: number): string {
  return value === 0 ? "No change to HP" : `${signed(value)} HP`;
}

type HpChangeProps = {
  value: number;
  /** A span goes where a paragraph cannot, as inside a button. */
  as?: "p" | "span";
  className?: string;
};

/** What a specialist or a lineup adds to the starting HP, or takes from it. */
export function HpChange({
  value,
  as: Tag = "p",
  className = "",
}: HpChangeProps) {
  return (
    <Tag className={`flex items-center gap-1.5 ${hpTone(value)} ${className}`}>
      <GameIcon src="/ui/hp.png" className="size-4" />
      <RunningNumber value={hpText(value)} />
    </Tag>
  );
}
