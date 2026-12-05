import { BoardOption } from "@/components/board-option";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { RunningNumber } from "@/components/running-number";
import { StepButton } from "@/components/step-button";
import type { ArmyUpgrade } from "@/lib/boards";
import { timesOf, type Army, type Side } from "@/lib/placement";

const SIDES: { side: Side; label: string; name: string; tone: string }[] = [
  { side: "yours", label: "Yours", name: "Your army", tone: "text-white" },
  { side: "enemy", label: "Enemy", name: "Enemy army", tone: "text-red-300" },
];

/** The metres an upgrade adds to the range of every unit it reaches. */
function metresOf({ effects }: ArmyUpgrade): number {
  return typeof effects?.range === "number" ? effects.range : 0;
}

type BoardArmiesProps = {
  /** What can be bought for a whole army that changes how far it reaches. */
  upgrades: ArmyUpgrade[];
  armies: Record<Side, Army>;
  /** Sets how many times an army has an upgrade. */
  onChange: (side: Side, upgrade: ArmyUpgrade, times: number) => void;
};

/**
 * What each player has bought between rounds that reaches a whole army: the
 * cards and the center upgrades that add range. One the game offers again
 * has a counter beside it.
 */
export function BoardArmies({ upgrades, armies, onChange }: BoardArmiesProps) {
  return (
    <section aria-label="Army Upgrades" className="flex flex-col gap-2.5">
      <h2 className="font-display text-sm text-ice uppercase">Army Upgrades</h2>

      {SIDES.map(({ side, label, name, tone }) => {
        const taken = armies[side].upgrades;
        const gain = upgrades.reduce(
          (total, upgrade) =>
            total + metresOf(upgrade) * (taken[upgrade.id] ?? 0),
          0,
        );

        return (
          <div
            key={side}
            role="group"
            aria-label={name}
            className="flex flex-col gap-1"
          >
            <p className={`flex items-baseline justify-between gap-3 ${tone}`}>
              {label}
              <span className={gain > 0 ? "" : "text-text-dim"}>
                <span className="sr-only">Range of ranged units: </span>
                <RunningNumber value={gain > 0 ? `+${gain} m` : "0 m"} /> range
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {upgrades.map((upgrade) => {
                const times = taken[upgrade.id] ?? 0;
                const most = timesOf(upgrade);

                return (
                  <div key={upgrade.id} className="flex items-center gap-1">
                    <BoardOption
                      name={upgrade.name}
                      description={upgrade.description}
                      icon={upgrade.icon}
                      art={
                        "glyph" in upgrade && !upgrade.glyph
                          ? "picture"
                          : "glyph"
                      }
                      side={side}
                      pressed={times > 0}
                      tip="over"
                      onToggle={() => onChange(side, upgrade, times > 0 ? 0 : 1)}
                    />
                    {most > 1 && (
                      <>
                        <StepButton
                          label={`One ${upgrade.name} fewer`}
                          disabled={times === 0}
                          onClick={() => onChange(side, upgrade, times - 1)}
                        >
                          <MinusIcon className="size-4" />
                        </StepButton>
                        <output
                          aria-live="polite"
                          className="w-5 text-center text-xl text-white tabular-nums"
                        >
                          <span className="sr-only">{upgrade.name} taken </span>
                          {times}
                          <span className="sr-only"> times</span>
                        </output>
                        <StepButton
                          label={`One ${upgrade.name} more`}
                          disabled={times === most}
                          onClick={() => onChange(side, upgrade, times + 1)}
                        >
                          <PlusIcon className="size-4" />
                        </StepButton>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
