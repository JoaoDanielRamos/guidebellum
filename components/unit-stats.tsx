"use client";

import Image from "next/image";
import { useState } from "react";
import { MinusIcon, PlusIcon, StatIcon } from "@/components/icons";
import { STATS } from "@/lib/stats";
import type { Level, UnitStats as Stats } from "@/lib/units";

const STEP_BUTTON =
  "grid size-8 place-items-center border border-edge text-sky transition-colors hover:border-edge-bright hover:text-white aria-disabled:border-edge/40 aria-disabled:text-text-dim/40";

type UnitStatsProps = {
  stats: Stats;
  /** In ascending order, starting from level 1. */
  levels: Level[];
};

/** The unit's stat panel, with a stepper to see the numbers at each level. */
export function UnitStats({ stats, levels }: UnitStatsProps) {
  const [index, setIndex] = useState(0);
  const level = levels[index];
  const isLowest = index === 0;
  const isHighest = index === levels.length - 1;
  const atLevel: Stats = {
    ...stats,
    hp: stats.hp * level.hp,
    attack: stats.attack * level.attack,
  };

  // Clamped, so the buttons can stay focusable at either end of the range.
  function step(by: number) {
    setIndex((current) =>
      Math.min(Math.max(current + by, 0), levels.length - 1),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-64 items-center justify-between bg-panel py-1 pr-1.5 pl-4">
        <p className="text-2xl font-semibold uppercase text-sky">Level</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Lower level"
            aria-disabled={isLowest}
            onClick={() => step(-1)}
            className={STEP_BUTTON}
          >
            <MinusIcon className="size-4" />
          </button>
          <Image
            src={`/ui/level-${level.level}.png`}
            alt=""
            width={44}
            height={44}
            unoptimized
            className="size-9"
          />
          <output aria-live="polite" className="sr-only">
            Level {level.level}
          </output>
          <button
            type="button"
            aria-label="Raise level"
            aria-disabled={isHighest}
            onClick={() => step(1)}
            className={STEP_BUTTON}
          >
            <PlusIcon className="size-4" />
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)] gap-x-4 gap-y-2 uppercase">
        {STATS.map((stat) => {
          const isCost = stat.key === "cost";
          // A stat the level has raised is lit up as a whole: icon, label and value.
          const raised =
            !isLowest && (stat.key === "hp" || stat.key === "attack");

          return (
            <div
              key={stat.key}
              className={`contents ${
                isCost
                  ? "text-2xl font-semibold text-credit"
                  : `text-xl ${raised ? "text-white" : "text-ice"}`
              }`}
            >
              <dt className="flex items-center gap-2.5">
                <StatIcon
                  stat={stat}
                  className={
                    isCost
                      ? "size-7"
                      : `mx-0.5 size-6 ${raised ? "" : "text-sky"}`
                  }
                />
                {stat.label}
              </dt>
              <dd className={isCost ? "" : "normal-case"}>
                {stat.format(atLevel)}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
