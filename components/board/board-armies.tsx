import { useRef, useState } from "react";
import { BoardOption, OptionSquare } from "@/components/board/board-option";
import { BoardPicker, Opener, Price } from "@/components/board/board-picker";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import { StepButton } from "@/components/ui/step-button";
import { firstOf } from "@/lib/board/army-picks";
import type { ArmyUpgrade } from "@/lib/board/boards";
import { timesOf, type Army, type Side } from "@/lib/board/placement";
import { changesReach } from "@/lib/board/reach";

const SIDES: {
  side: Side;
  label: string;
  name: string;
  tone: string;
  count: string;
  add: string;
}[] = [
  {
    side: "yours",
    label: "Yours",
    name: "Your army",
    tone: "text-white",
    count: "bg-edge-bright",
    add: "Add an upgrade to your army",
  },
  {
    side: "enemy",
    label: "Enemy",
    name: "Enemy army",
    tone: "text-red-300",
    count: "bg-red-300",
    add: "Add an upgrade to the enemy army",
  },
];

/** Where each upgrade is bought, in the order the list shows them. */
const SHELVES: { label: string; holds: (upgrade: ArmyUpgrade) => boolean }[] = [
  { label: "Reinforcement Cards", holds: (upgrade) => !("center" in upgrade) },
  {
    label: "Research Center",
    holds: (upgrade) => "center" in upgrade && upgrade.center === "research",
  },
  {
    label: "Command Center",
    holds: (upgrade) => "center" in upgrade && upgrade.center === "command",
  },
];

/** The metres an upgrade adds to the range of every unit it reaches. */
function metresOf({ effects }: ArmyUpgrade): number {
  return typeof effects?.range === "number" ? effects.range : 0;
}

/** A card is drawn as its picture, a center upgrade as its sign. */
function artOf(upgrade: ArmyUpgrade) {
  return "glyph" in upgrade && !upgrade.glyph ? "picture" : "glyph";
}

type ArmyRowProps = {
  upgrade: ArmyUpgrade;
  side: Side;
  times: number;
  /** The name of the upgrade this one waits for, while it does. */
  waitsFor?: string;
  onChange: (times: number) => void;
};

/**
 * One upgrade in the list: a click buys it and a second click gives it back.
 * One the game offers again has a counter once it is bought.
 */
function ArmyRow({ upgrade, side, times, waitsFor, onChange }: ArmyRowProps) {
  const row = useRef<HTMLButtonElement>(null);
  const most = timesOf(upgrade);
  const counted = most > 1 && times > 0;
  const waits = waitsFor !== undefined;

  return (
    <li className="flex items-center gap-2 p-1 hover:bg-panel has-[[aria-pressed=true]]:bg-panel">
      <button
        ref={row}
        type="button"
        aria-pressed={times > 0}
        aria-disabled={waits}
        onClick={waits ? undefined : () => onChange(times > 0 ? 0 : 1)}
        className="group/option flex min-w-0 flex-1 items-center gap-2.5 text-left aria-disabled:cursor-not-allowed"
      >
        <OptionSquare
          icon={upgrade.icon}
          art={artOf(upgrade)}
          side={side}
          picked={times > 0}
          unavailable={waits}
          reaches={changesReach(upgrade.effects)}
          asIs
        />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-base leading-tight ${waits ? "text-text-dim" : "text-white"}`}
          >
            {upgrade.name}
          </span>
          <span className="block text-sm leading-tight text-text-dim">
            {waits && <span className="text-sky">After {waitsFor} · </span>}
            {upgrade.description}
          </span>
        </span>
        {!counted && <Price cost={upgrade.cost} />}
      </button>
      {counted && (
        <span className="flex shrink-0 items-center gap-1">
          <StepButton
            label={`One ${upgrade.name} fewer`}
            onClick={() => {
              onChange(times - 1);
              // The counter goes with the last one, so focus goes to the row.
              if (times === 1) row.current?.focus();
            }}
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
            onClick={() => onChange(times + 1)}
          >
            <PlusIcon className="size-4" />
          </StepButton>
        </span>
      )}
    </li>
  );
}

type ArmySideProps = (typeof SIDES)[number] & {
  upgrades: ArmyUpgrade[];
  /** How many times the army has each upgrade, by its id. */
  taken: Record<string, number>;
  onChange: (upgrade: ArmyUpgrade, times: number) => void;
};

/**
 * What one army has bought, as squares, then a plus that opens everything it
 * can buy. On a wide screen the list opens beside the block this is in, over
 * the board, so that block has to be the one it is placed against.
 */
function ArmySide({
  side,
  label,
  name,
  tone,
  count,
  add,
  upgrades,
  taken,
  onChange,
}: ArmySideProps) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  const bought = upgrades.filter(({ id }) => (taken[id] ?? 0) > 0);
  const gain = upgrades.reduce(
    (total, upgrade) => total + metresOf(upgrade) * (taken[upgrade.id] ?? 0),
    0,
  );

  return (
    <div
      role="group"
      aria-label={name}
      className="relative flex flex-col gap-1 lg:static"
    >
      <p className={`flex items-baseline justify-between gap-3 ${tone}`}>
        {label}
        <span className={gain > 0 ? "" : "text-text-dim"}>
          <span className="sr-only">Range of ranged units: </span>
          <RunningNumber value={gain > 0 ? `+${gain} m` : "0 m"} /> range
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-1">
        {bought.map((upgrade) => {
          const times = taken[upgrade.id];

          return (
            <div key={upgrade.id} className="relative">
              <BoardOption
                name={times > 1 ? `${upgrade.name} ×${times}` : upgrade.name}
                description={upgrade.description}
                icon={upgrade.icon}
                art={artOf(upgrade)}
                side={side}
                pressed
                reaches={changesReach(upgrade.effects)}
                asIs
                tip="over"
                onToggle={() => {
                  onChange(upgrade, 0);
                  // The square goes with the upgrade, so focus goes to the plus.
                  opener.current?.focus();
                }}
              />
              {/* In the corner the range mark and the tick leave free. */}
              {times > 1 && (
                <span
                  aria-hidden
                  className={`pointer-events-none absolute bottom-0 left-0 grid h-4 min-w-4 place-items-center px-0.5 font-display text-[0.6rem] text-void ${count}`}
                >
                  {times}
                </span>
              )}
            </div>
          );
        })}
        <Opener
          ref={opener}
          label={add}
          open={open}
          onClick={() => setOpen(!open)}
        />
      </div>

      <BoardPicker
        label={`Army Upgrades, ${label}`}
        note="Ticked ones are on the board · marked ones change range"
        open={open}
        onClose={() => setOpen(false)}
        returnTo={opener}
        place="max-lg:inset-x-0 max-lg:top-[calc(100%+0.375rem)] lg:bottom-0 lg:left-[calc(100%+0.375rem)]"
        className="lg:w-[min(44rem,calc(100vw-19rem))] lg:max-w-none"
      >
        {/* The cards fill the first column and the two centers share the
            second, one right under the other. */}
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-[1.2fr_1fr] sm:grid-rows-[auto_1fr]">
          {SHELVES.map(({ label: shelf, holds }, place) => (
            <div
              key={shelf}
              role="group"
              aria-label={shelf}
              className={place === 0 ? "sm:row-span-2" : undefined}
            >
              <p className="mb-1 text-sm text-text-dim">{shelf}</p>
              <ul className="flex flex-col gap-0.5">
                {upgrades.filter(holds).map((upgrade) => {
                  const times = taken[upgrade.id] ?? 0;
                  const first = firstOf(upgrade.id);
                  const waits =
                    first !== undefined && times === 0 && !(taken[first] > 0);

                  return (
                    <ArmyRow
                      key={upgrade.id}
                      upgrade={upgrade}
                      side={side}
                      times={times}
                      waitsFor={
                        waits
                          ? upgrades.find(({ id }) => id === first)?.name
                          : undefined
                      }
                      onChange={(next) => onChange(upgrade, next)}
                    />
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </BoardPicker>
    </div>
  );
}

type BoardArmiesProps = {
  /** What can be bought for a whole army. */
  upgrades: ArmyUpgrade[];
  armies: Record<Side, Army>;
  /** Sets how many times an army has an upgrade. */
  onChange: (side: Side, upgrade: ArmyUpgrade, times: number) => void;
};

/**
 * What each player has bought between rounds that reaches a whole army: the
 * reinforcement cards and the upgrades of the two centers. Each side shows
 * what it has, with a plus that opens the rest. The line of metres counts
 * only what adds range.
 */
export function BoardArmies({ upgrades, armies, onChange }: BoardArmiesProps) {
  return (
    <section aria-label="Army Upgrades" className="flex flex-col gap-2.5">
      <h2 className="font-display text-sm text-ice uppercase">Army Upgrades</h2>

      {SIDES.map((about) => (
        <ArmySide
          key={about.side}
          {...about}
          upgrades={upgrades}
          taken={armies[about.side].upgrades}
          onChange={(upgrade, times) => onChange(about.side, upgrade, times)}
        />
      ))}
    </section>
  );
}
