"use client";

import { useState } from "react";
import { StatIcon } from "@/components/icons";
import { LevelStepper } from "@/components/level-stepper";
import { RunningNumber } from "@/components/running-number";
import { STATS } from "@/lib/stats";
import type { Level, UnitStats as Stats } from "@/lib/units";

type UnitStatsProps = {
  stats: Stats;
  /** In ascending order, starting from level 1. */
  levels: Level[];
};

/** The unit's stat panel, with a stepper to see the numbers at each level. */
export function UnitStats({ stats, levels }: UnitStatsProps) {
  const [level, setLevel] = useState(1);
  const scale = levels[level - 1];
  const isLowest = level === 1;
  const atLevel: Stats = {
    ...stats,
    hp: stats.hp * scale.hp,
    attack: stats.attack * scale.attack,
  };

  return (
    <div className="flex flex-col gap-4">
      <LevelStepper
        level={level}
        highest={levels.length}
        onChange={setLevel}
        className="max-w-64"
      />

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
                <RunningNumber value={stat.format(atLevel)} />
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
