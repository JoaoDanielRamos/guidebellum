"use client";

import { useCallback, useState } from "react";
import { CONTROL } from "@/components/control";
import { hpTone } from "@/components/hp-change";
import { HpGauge } from "@/components/hp-gauge";
import { OpeningPanel } from "@/components/opening-panel";
import { LineupTile, SpecialistTile } from "@/components/opening-tile";
import { SectionTab } from "@/components/section-tab";
import { SeatPanel, TeamTotal } from "@/components/team-opening";
import type {
  Mode,
  OpeningLineup,
  OpeningPick,
  OpeningSpecialist,
} from "@/lib/openings";

const MODES: Mode[] = ["1v1", "2v2"];

/** The players of a team, in words. A 1v1 match has the first one only. */
const SEATS = [
  { label: "You", who: "you", whose: "your", idle: "Pick for you" },
  {
    label: "Teammate",
    who: "your teammate",
    whose: "their",
    idle: "Pick for your teammate",
  },
];

const TOGGLE = `${CONTROL} px-3.5 aria-pressed:border-edge-bright aria-pressed:bg-signal aria-pressed:text-white`;

const TILES = "mt-4 grid gap-3";

/** The picks with one player's changed. */
function repick(
  picks: OpeningPick[],
  seat: number,
  change: Partial<OpeningPick>,
): OpeningPick[] {
  return picks.map((made, index) =>
    index === seat ? { ...made, ...change } : made,
  );
}

/** The tile under the pointer or the focus. */
/** What the line under the number says while no tile is previewed. */
const HINT =
  "Hover over a specialist or a lineup below to see how far it would move the total.";

type Preview = { of: "specialist" | "lineup"; id: string };

type OpeningBuilderProps = {
  /** The HP a player has before the specialist and the lineup change it. */
  baseHp: Record<Mode, number>;
  specialists: OpeningSpecialist[];
  lineups: OpeningLineup[];
  /** What is picked to begin with, for each player of a team. */
  picks: OpeningPick[];
};

/**
 * The start of a match put together: a specialist and a starting lineup, with
 * the HP they start a player on. Every other specialist and lineup is a tile
 * with the HP it would give in the place of the one picked.
 */
export function OpeningBuilder({
  baseHp,
  specialists,
  lineups,
  picks: firstPicks,
}: OpeningBuilderProps) {
  const [mode, setMode] = useState<Mode>("1v1");
  const [seat, setSeat] = useState(0);
  // By id. The lists are read again from the props on every render.
  const [picks, setPicks] = useState(firstPicks);
  const [preview, setPreview] = useState<Preview | null>(null);

  const isTeam = mode === "2v2";
  const base = baseHp[mode];
  const picking = isTeam ? seat : 0;
  const { who, whose } = SEATS[picking];

  const openings = picks.map((pick) => {
    const specialist =
      specialists.find(({ id }) => id === pick.specialist) ?? specialists[0];
    const lineup = lineups.find(({ id }) => id === pick.lineup) ?? lineups[0];

    return { specialist, lineup, total: base + specialist.hp + lineup.hp };
  });
  const current = openings[picking];
  const team = openings.reduce((sum, { total }) => sum + total, 0);

  // What the tile under the pointer would start the player on, unless it is the pick.
  let other: { name: string; total: number } | undefined;
  if (preview?.of === "specialist" && preview.id !== current.specialist.id) {
    const specialist = specialists.find(({ id }) => id === preview.id);
    if (specialist) {
      other = {
        name: specialist.name,
        total: base + specialist.hp + current.lineup.hp,
      };
    }
  }
  if (preview?.of === "lineup" && preview.id !== current.lineup.id) {
    const lineup = lineups.find(({ id }) => id === preview.id);
    if (lineup) {
      other = {
        name: lineup.name,
        total: base + current.specialist.hp + lineup.hp,
      };
    }
  }
  const shift = other ? other.total - current.total : 0;

  /** What the line under the number says of a pick that would start the player on that much. */
  const say = (name: string, total: number) => {
    const gap = total - current.total;
    const far = gap > 0 ? `${gap} more` : gap < 0 ? `${-gap} less` : "the same";

    return `${name} would start ${who} on ${total}, ${far}${
      isTeam ? `, and your team on ${team + gap}` : ""
    }.`;
  };
  // Everything the line can come to say with these picks.
  const sayable = [
    HINT,
    ...specialists.map(({ name, hp }) =>
      say(name, base + hp + current.lineup.hp),
    ),
    ...lineups.map(({ name, hp }) =>
      say(name, base + current.specialist.hp + hp),
    ),
  ];

  // The gauge runs from the worst start to the best one, for as many players as it counts.
  const players = isTeam ? openings.length : 1;
  const shown = isTeam ? team : current.total;
  const changes = [specialists, lineups].map((list) =>
    list.map(({ hp }) => hp),
  );
  const low = base + Math.min(...changes[0]) + Math.min(...changes[1]);
  const high = base + Math.max(...changes[0]) + Math.max(...changes[1]);

  const outlook = (
    <>
      {/*
        The line keeps the room of the longest thing it can say, however the
        words wrap: all of them lie under it unseen. So what it says of the
        tile under the pointer never moves that tile. A screen that is only
        touched has no pointer to hover with, and goes without the line.
      */}
      <p className="grid text-lg [@media(hover:none)]:hidden">
        {sayable.map((text) => (
          <span
            key={text}
            aria-hidden="true"
            className="invisible [grid-area:1/1]"
          >
            {text}
          </span>
        ))}
        <span
          className={`[grid-area:1/1] ${other ? hpTone(shift) : "text-text-dim"}`}
        >
          {other ? say(other.name, other.total) : HINT}
        </span>
      </p>
      <HpGauge
        low={low * players}
        high={high * players}
        base={base * players}
        value={shown}
        preview={other ? shown + shift : undefined}
      />
    </>
  );

  // The tiles are kept from rendering again while only the preview changes,
  // which takes callbacks that stay the same.
  const pickSpecialist = useCallback(
    (id: string) => {
      setPicks((was) => repick(was, picking, { specialist: id }));
      setPreview(null);
    },
    [picking],
  );
  const pickLineup = useCallback(
    (id: string) => {
      setPicks((was) => repick(was, picking, { lineup: id }));
      setPreview(null);
    },
    [picking],
  );
  const previewSpecialist = useCallback(
    (id: string | null) => setPreview(id ? { of: "specialist", id } : null),
    [],
  );
  const previewLineup = useCallback(
    (id: string | null) => setPreview(id ? { of: "lineup", id } : null),
    [],
  );

  // The preview lasts until the pointer is off the list, and not only off a
  // tile: on its way from one tile to the next the line does not blink.
  const endPreview = () => setPreview(null);

  const choose = (change: () => void) => {
    change();
    setPreview(null);
  };

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 text-base text-text-dim">
        <div role="group" aria-label="Mode" className="flex items-center gap-2">
          <span>Mode</span>
          {MODES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === mode}
              onClick={() => choose(() => setMode(name))}
              className={TOGGLE}
            >
              {name}
            </button>
          ))}
        </div>
        {isTeam && (
          <div
            role="group"
            aria-label="Picking for"
            className="flex items-center gap-2"
          >
            <span>Picking for</span>
            {SEATS.map(({ label }, index) => (
              <button
                key={label}
                type="button"
                aria-pressed={index === seat}
                onClick={() => choose(() => setSeat(index))}
                className={TOGGLE}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {isTeam ? (
        <div className="mt-5 flex flex-col gap-4">
          <div className="flex flex-wrap gap-4">
            {openings.map((opening, index) => (
              <SeatPanel
                key={SEATS[index].label}
                label={SEATS[index].label}
                idle={SEATS[index].idle}
                specialist={opening.specialist}
                lineup={opening.lineup}
                base={base}
                total={opening.total}
                active={index === seat}
                onSelect={() => choose(() => setSeat(index))}
              />
            ))}
          </div>
          <TeamTotal
            total={team}
            shares={openings.map(({ total }, index) => ({
              label: SEATS[index].label,
              total,
            }))}
          >
            {outlook}
          </TeamTotal>
        </div>
      ) : (
        <OpeningPanel
          specialist={current.specialist}
          lineup={current.lineup}
          mode={mode}
          base={base}
          total={current.total}
        >
          {outlook}
        </OpeningPanel>
      )}

      <section aria-label="Specialists" className="mt-10">
        <SectionTab>Specialists</SectionTab>
        <p className="mt-4 max-w-[70ch] text-text-dim">
          Each card shows the HP {who} would start on with that specialist and{" "}
          {whose} lineup, and how far it is from {whose} pick.
        </p>
        <ul
          onPointerLeave={endPreview}
          className={`${TILES} grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))]`}
        >
          {specialists.map((specialist) => (
            <li key={specialist.id}>
              <SpecialistTile
                specialist={specialist}
                total={base + specialist.hp + current.lineup.hp}
                change={specialist.hp - current.specialist.hp}
                picked={specialist.id === current.specialist.id}
                who={who}
                onPick={pickSpecialist}
                onPreview={previewSpecialist}
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Starting Lineups" className="mt-10">
        <SectionTab>Starting Lineups</SectionTab>
        <p className="mt-4 max-w-[70ch] text-text-dim">
          Each card shows the HP {who} would start on with that lineup and{" "}
          {whose} specialist, and how far it is from {whose} pick.
        </p>
        <ul
          onPointerLeave={endPreview}
          className={`${TILES} grid-cols-[repeat(auto-fill,minmax(14.5rem,1fr))]`}
        >
          {lineups.map((lineup) => (
            <li key={lineup.id}>
              <LineupTile
                lineup={lineup}
                total={base + current.specialist.hp + lineup.hp}
                change={lineup.hp - current.lineup.hp}
                picked={lineup.id === current.lineup.id}
                who={who}
                onPick={pickLineup}
                onPreview={previewLineup}
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
