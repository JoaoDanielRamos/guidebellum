import { RunningNumber } from "@/components/ui/running-number";

type HpGaugeProps = {
  /** The lowest and the highest HP a start can come to. */
  low: number;
  high: number;
  /** The HP before a specialist and a lineup change it. */
  base: number;
  value: number;
  /** What the HP would be with the pick under the pointer. */
  preview?: number;
};

const MOVE = "duration-350 ease-out motion-reduce:transition-none";

/**
 * Where a starting HP stands between the lowest and the highest there is. The
 * bar is filled from the base to the HP, and a dashed mark shows where another
 * pick would put it. Every number it draws is written out beside it, so it is
 * kept from screen readers.
 */
export function HpGauge({ low, high, base, value, preview }: HpGaugeProps) {
  const share = (hp: number) => `${(hp / (high - low)) * 100}%`;
  const at = (hp: number) => share(hp - low);

  return (
    <div aria-hidden="true" className="pt-1.5">
      <div className="relative h-3 border border-edge bg-row-dim">
        <span
          style={{
            left: at(Math.min(base, value)),
            width: share(Math.abs(value - base)),
          }}
          className={`absolute inset-y-0 transition-[left,width] ${MOVE} ${
            value < base ? "bg-credit-soft" : "bg-sky"
          }`}
        />
        <span
          style={{ left: at(base) }}
          className="absolute -inset-y-1.75 -ml-px w-0.5 bg-text-dim"
        />
        {preview !== undefined && (
          <span
            style={{ left: at(preview) }}
            className="absolute -inset-y-2.25 -ml-0.75 w-1.5 border border-dashed border-white"
          />
        )}
        <span
          style={{ left: at(value) }}
          className={`absolute -inset-y-2.25 -ml-0.5 w-1 bg-white shadow-[0_0_0.75rem_rgb(168_200_253/0.9)] transition-[left] ${MOVE}`}
        />
      </div>
      <div className="relative mt-3 h-6 text-base text-text-dim tabular-nums">
        <span className="absolute left-0">
          <RunningNumber value={low} />
        </span>
        <span
          style={{ left: at(base) }}
          className="absolute -translate-x-1/2 whitespace-nowrap"
        >
          Base <RunningNumber value={base} />
        </span>
        <span className="absolute right-0">
          <RunningNumber value={high} />
        </span>
      </div>
    </div>
  );
}
