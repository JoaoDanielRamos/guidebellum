"use client";

import Image from "next/image";
import { Fragment, useState, type ReactNode } from "react";
import { frameStyles } from "@/components/ui/frame";
import { CostIcon, GameIcon } from "@/components/ui/icons";
import { RunningNumber } from "@/components/ui/running-number";
import type { Side } from "@/lib/board/layout";
import { AGAINST, ringsOf, type Reach } from "@/lib/board/reach";

export type PillSubject = {
  /** Different whenever anything the pill shows is. */
  key: string;
  name: string;
  thumbnail: string;
  cost: number;
  /** Said before the name: "Placing" or "Enemy". */
  note?: string;
  side: Side;
  /** For a squad on the board: how far it reaches, or that it fights in melee. */
  reach?: Reach | "melee";
  /** What hangs under the pill: the controls of the squad that is picked. */
  tray?: ReactNode;
};

/** A lit plate with the game's cut corners, blue for the player and red for the enemy. */
const PLATES: Record<Side, { plate: string; note: string }> = {
  yours: {
    plate: frameStyles({ shape: "button", tone: "active" }),
    note: "text-sky",
  },
  enemy: {
    plate: frameStyles({ shape: "button", tone: "enemy" }),
    note: "text-red-200",
  },
};

/**
 * The unit in hand, named near the top of the screen: the squad that is
 * picked, or the unit being set down. It slides down when there is one and
 * back up when there is none. It stays on screen however far the page is
 * scrolled, which the line above the board does not.
 */
export function BoardPill({ subject }: { subject?: PillSubject }) {
  // What the pill said last, kept so the words stay on it while it slides away.
  const [last, setLast] = useState(subject);
  if (subject && subject.key !== last?.key) setLast(subject);

  const said = subject ?? last;
  const look = PLATES[said?.side ?? "yours"];

  // The pill is on the page from the start, out of sight, so that the first
  // time it has something to say it slides in like every other time. On a
  // phone it hangs under the header's bar, which stays on screen there.
  return (
    <div className="pointer-events-none fixed inset-x-0 top-10 z-50 flex justify-center px-4 max-sm:top-16">
      <div
        // Out of sight, its buttons are out of reach too.
        inert={!subject}
        className={`flex max-w-full flex-col items-center transition duration-300 motion-reduce:transition-none ${
          subject
            ? "translate-y-0 opacity-100 ease-out"
            : // Its own height and the gap above it: out past the top of the screen.
              "-translate-y-[calc(100%+2.5rem)] opacity-0 ease-in max-sm:-translate-y-[calc(100%+4rem)]"
        }`}
      >
        {/* The line above the board already tells a screen reader the same thing. */}
        <p
          aria-hidden
          className={`${look.plate} flex max-w-full flex-wrap items-center justify-center gap-x-3 py-1 pr-4 pl-1 whitespace-nowrap drop-shadow-lg drop-shadow-black/70`}
        >
          {said && (
            <>
              {/* The portrait's corner is cut with the plate's. */}
              <Image
                src={said.thumbnail}
                alt=""
                width={174}
                height={174}
                sizes="2.5rem"
                className="size-9 object-cover [clip-path:polygon(0.375rem_0,100%_0,100%_100%,0_100%,0_0.375rem)]"
              />
              <span className="flex items-baseline gap-2">
                {said.note && (
                  <span className={`text-lg ${look.note}`}>{said.note}</span>
                )}
                <span className="font-display text-base text-white">
                  {said.name}
                </span>
              </span>
              <span className="flex items-center gap-1 text-lg font-semibold text-credit tabular-nums">
                <CostIcon className="size-5" />
                {said.cost}
              </span>
              {said.reach && (
                // On a narrow screen the reach has a line of the plate to itself.
                <span className="flex items-center gap-1.5 text-lg text-white max-sm:basis-full max-sm:justify-center sm:border-l sm:border-white/25 sm:pl-3">
                  <GameIcon src="/ui/range.png" className="size-5" />
                  {said.reach === "melee"
                    ? "Melee"
                    : ringsOf(said.reach).map(({ against, metres }, index) => (
                        <Fragment key={against === "air" ? "air" : "main"}>
                          {index > 0 && <span className={look.note}>·</span>}
                          <span>
                            {AGAINST[against] && (
                              <span className={look.note}>
                                {AGAINST[against]}{" "}
                              </span>
                            )}
                            <RunningNumber value={`${metres} m`} />
                          </span>
                        </Fragment>
                      ))}
                </span>
              )}
            </>
          )}
        </p>
        {said?.tray}
      </div>
    </div>
  );
}
