import type { ReactNode } from "react";
import { HpChange, signed } from "@/components/openings/hp-change";
import { HpTotal } from "@/components/openings/hp-total";
import { SpecialistGifts } from "@/components/openings/specialist-gifts";
import { SpecialistPlate } from "@/components/openings/specialist-plate";
import { SquadPicture } from "@/components/openings/squad-picture";
import { CONTROL } from "@/components/ui/control";
import { frameStyles } from "@/components/ui/frame";
import { RunningNumber } from "@/components/ui/running-number";
import type { OpeningLineup, OpeningSpecialist } from "@/lib/game/openings";

type PlayerPanelProps = {
  /** Whose opening it is: "You" or "Teammate". */
  label: string;
  /** What the button says while the picks below are for the other player. */
  idle: string;
  specialist: OpeningSpecialist;
  lineup: OpeningLineup;
  /** The HP of the mode before the picks change it. */
  base: number;
  total: number;
  /** The picks below are for this player. */
  active: boolean;
  onSelect: () => void;
};

/** One player's opening in a team match, with the HP it starts that player on. */
export function PlayerPanel({
  label,
  idle,
  specialist,
  lineup,
  base,
  total,
  active,
  onSelect,
}: PlayerPanelProps) {
  return (
    <section
      aria-label={label}
      className={`${frameStyles({ tone: active ? "lit" : "panel" })} min-w-0 flex-[1_1_30rem] px-5.5 py-5`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className={`font-display text-lg ${active ? "text-white" : "text-ice"}`}
        >
          {label}
        </h2>
        <button
          type="button"
          aria-pressed={active}
          onClick={onSelect}
          className={`${CONTROL} h-8 px-3 text-base aria-pressed:border-edge-bright aria-pressed:bg-signal aria-pressed:text-white`}
        >
          {active ? "Picking" : idle}
        </button>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-4.5">
        <div className="w-33 shrink-0 self-start">
          <SpecialistPlate specialist={specialist} sizes="8.25rem">
            <HpChange
              as="span"
              value={specialist.hp}
              className="justify-center text-base"
            />
          </SpecialistPlate>
        </div>
        <div className="flex min-w-0 flex-[1_1_15rem] flex-col gap-1.5">
          <p>{specialist.description}</p>
          <SpecialistGifts gifts={specialist.gives} className="mt-1.5" />
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <ul className="flex gap-2.5">
              {lineup.squads.map((squad) => (
                <li key={squad.unit.slug}>
                  <SquadPicture {...squad} linked />
                </li>
              ))}
            </ul>
            <HpChange value={lineup.hp} className="ml-1.5" />
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-baseline gap-x-3.5 gap-y-1 border-t border-edge/60 pt-3">
        <p className="text-xl font-semibold text-sky uppercase">Initial HP</p>
        <p className="text-base text-text-dim tabular-nums">
          <RunningNumber value={base} /> base{" "}
          <RunningNumber value={signed(specialist.hp)} />{" "}
          <RunningNumber value={signed(lineup.hp)} />
        </p>
        <p className="ml-auto font-display text-[2.5rem] leading-none font-bold text-white">
          <RunningNumber value={total} />
        </p>
      </div>
    </section>
  );
}

type TeamTotalProps = {
  total: number;
  /** Each player's share of it, by the player's label. */
  shares: { label: string; total: number }[];
  /** How the total stands against the other picks: shown beside it. */
  children: ReactNode;
};

/** What the two openings of a team come to together. */
export function TeamTotal({ total, shares, children }: TeamTotalProps) {
  return (
    <section
      aria-label="Team"
      className={`${frameStyles({ tone: "raised" })} flex flex-wrap items-center gap-x-11 gap-y-5 px-6 pt-5 pb-5.5`}
    >
      <HpTotal label="Team HP" value={total} />
      <div className="flex min-w-0 flex-[1_1_23.75rem] flex-col gap-2.5">
        {children}
      </div>
      <dl className="flex flex-[0_1_15rem] flex-col gap-1 text-xl">
        {shares.map((share) => (
          <div key={share.label} className="flex justify-between gap-4">
            <dt>{share.label}</dt>
            <dd className="text-white">
              <RunningNumber value={share.total} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
