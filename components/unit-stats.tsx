"use client";

import { useState } from "react";
import { BurstIcon, LevelUpIcon, StatIcon } from "@/components/ui/icons";
import { LevelStepper } from "@/components/ui/level-stepper";
import { RunningNumber } from "@/components/ui/running-number";
import { STATS } from "@/lib/game/stats";
import { expAt } from "@/lib/game/unit-exp";
import type { Level, UnitStats as Stats } from "@/lib/game/units";

/** A list of stats: the name with its icon, then the value. */
const LIST =
  "grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)] gap-x-4 gap-y-2 uppercase";

/** A stat the level has changed is lit up as a whole: icon, label and value. */
function rowStyles(lit: boolean): string {
  return `contents text-xl ${lit ? "text-white" : "text-ice"}`;
}

function iconStyles(lit: boolean): string {
  return `mx-0.5 size-6 shrink-0 ${lit ? "" : "text-sky"}`;
}

type UnitStatsProps = {
  stats: Stats;
  /** In ascending order, starting from level 1. */
  levels: Level[];
  /** The EXP the squad needs for each level after the first. */
  levelExp: number[];
  /** The EXP one of its units gives when killed, at each level. */
  killExp: number[];
};

/**
 * The unit's stat panel, with a stepper to see the numbers at each level.
 * Under the stats the game's own panel has come the squad's EXP: what it
 * needs for its next level, and what killing it gives.
 */
export function UnitStats({
  stats,
  levels,
  levelExp,
  killExp,
}: UnitStatsProps) {
  const [level, setLevel] = useState(1);
  const scale = levels[level - 1];
  const isLowest = level === 1;
  const atLevel: Stats = {
    ...stats,
    hp: stats.hp * scale.hp,
    attack: stats.attack * scale.attack,
  };
  const exp = expAt({ levelExp, killExp, unitCount: stats.unitCount }, level);
  const hasNext = exp.toNext !== undefined;

  return (
    <div className="flex flex-col gap-4">
      <LevelStepper
        level={level}
        highest={levels.length}
        onChange={setLevel}
        className="max-w-64"
      />

      <div className="flex flex-col gap-3.5">
        <dl className={LIST}>
          {STATS.map((stat) => {
            const isCost = stat.key === "cost";
            const raised =
              !isLowest && (stat.key === "hp" || stat.key === "attack");

            return (
              <div
                key={stat.key}
                className={
                  isCost
                    ? "contents text-2xl font-semibold text-credit"
                    : rowStyles(raised)
                }
              >
                <dt className="flex items-center gap-2.5">
                  <StatIcon
                    stat={stat}
                    className={isCost ? "size-7" : iconStyles(raised)}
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

        <dl className={`${LIST} border-t border-edge/60 pt-3.5`}>
          <div className={rowStyles(!isLowest && hasNext)}>
            <dt className="flex items-center gap-2.5">
              <LevelUpIcon className={iconStyles(!isLowest && hasNext)} />
              {hasNext ? `EXP to level ${level + 1}` : "EXP to next level"}
            </dt>
            <dd className="normal-case">
              <RunningNumber
                value={exp.toNext ?? "Max level"}
                className={hasNext ? "" : "text-text-dim"}
              />
            </dd>
          </div>
          <div className={rowStyles(!isLowest)}>
            <dt className="flex items-center gap-2.5">
              <BurstIcon className={iconStyles(!isLowest)} />
              EXP when killed
            </dt>
            <dd className="normal-case">
              <RunningNumber value={exp.whenKilled} />
              {exp.each !== undefined && (
                <span className="block text-base leading-5 text-text-dim">
                  <RunningNumber value={`${exp.each} each`} />
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
