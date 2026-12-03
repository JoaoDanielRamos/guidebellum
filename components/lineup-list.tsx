"use client";

import { useId, useState, type ReactNode } from "react";
import { CONTROL } from "@/components/control";
import { Frame } from "@/components/frame";
import { HpChange } from "@/components/hp-change";
import { ChevronDownIcon } from "@/components/icons";

type LineupListProps = {
  /** Mode name -> the HP a player has before anything changes it. */
  baseHp: Record<string, number>;
  specialists: { id: string; name: string; hp: number }[];
  lineups: { id: string; hp: number; squads: ReactNode }[];
};

/**
 * The starting lineups with the HP each one changes. Choosing a specialist
 * adds what a match would start on with that specialist and each lineup.
 */
export function LineupList({ baseHp, specialists, lineups }: LineupListProps) {
  const selectId = useId();
  const modes = Object.keys(baseHp);
  const [mode, setMode] = useState(modes[0]);
  const [specialistId, setSpecialistId] = useState("");
  const specialist = specialists.find(({ id }) => id === specialistId);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-base text-text-dim">
        <div className="flex items-center gap-2">
          <label htmlFor={selectId}>Specialist</label>
          <span className="relative">
            <select
              id={selectId}
              value={specialistId}
              onChange={(event) => setSpecialistId(event.target.value)}
              className={`${CONTROL} appearance-none pr-8 pl-3`}
            >
              <option value="">Not chosen</option>
              {specialists.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-sky" />
          </span>
        </div>

        <fieldset className="flex items-center gap-2">
          <legend className="float-left mr-2">Mode</legend>
          {modes.map((name) => (
            <label key={name} className="cursor-pointer">
              <input
                type="radio"
                name={`${selectId}-mode`}
                checked={mode === name}
                onChange={() => setMode(name)}
                className="peer sr-only"
              />
              <span
                className={`${CONTROL} flex items-center px-3 peer-checked:border-edge-bright peer-checked:bg-signal peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky`}
              >
                {name}
              </span>
            </label>
          ))}
        </fieldset>

        <p aria-live="polite" className="basis-full sm:basis-auto">
          {specialist
            ? `Initial HP in ${mode} with ${specialist.name}`
            : `Choose a specialist to see the initial HP in ${mode}`}
        </p>
      </div>

      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {lineups.map((lineup) => (
          <li key={lineup.id}>
            <Frame className="flex h-full flex-col gap-2.5 p-3 pb-4">
              {lineup.squads}
              {/* As tall with the initial HP as without, so that choosing
                  a specialist moves nothing. */}
              <div className="mt-auto flex min-h-8 items-center justify-between gap-3">
                <HpChange value={lineup.hp} />
                {specialist && (
                  <p className="flex items-baseline gap-2 text-base text-text-dim">
                    Initial HP
                    <span className="text-2xl leading-none font-semibold text-white">
                      {baseHp[mode] + specialist.hp + lineup.hp}
                    </span>
                  </p>
                )}
              </div>
            </Frame>
          </li>
        ))}
      </ul>
    </>
  );
}
