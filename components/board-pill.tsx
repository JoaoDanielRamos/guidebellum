"use client";

import Image from "next/image";
import { useState } from "react";
import { frameStyles } from "@/components/frame";
import { CostIcon } from "@/components/icons";
import type { Side } from "@/lib/placement";

export type PillSubject = {
  name: string;
  thumbnail: string;
  cost: number;
  /** Said before the name: "Placing" or "Enemy". */
  note?: string;
  side: Side;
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

function same(a: PillSubject, b?: PillSubject): boolean {
  return (
    a.name === b?.name &&
    a.thumbnail === b.thumbnail &&
    a.cost === b.cost &&
    a.note === b.note &&
    a.side === b.side
  );
}

/**
 * The unit in hand, named near the top of the screen: the squad that is
 * picked, or the unit being set down. It slides down when there is one and
 * back up when there is none. It stays on screen however far the page is
 * scrolled, which the line above the board does not.
 */
export function BoardPill({ subject }: { subject?: PillSubject }) {
  // What the pill said last, kept so the words stay on it while it slides away.
  const [last, setLast] = useState(subject);
  if (subject && !same(subject, last)) setLast(subject);

  const said = subject ?? last;
  const look = PLATES[said?.side ?? "yours"];

  // The pill is on the page from the start, out of sight, so that the first
  // time it has something to say it slides in like every other time.
  return (
    // The line above the board already tells a screen reader the same thing.
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-10 z-50 flex justify-center px-4"
    >
      <p
        className={`${look.plate} flex items-center gap-3 py-1 pr-4 pl-1 whitespace-nowrap drop-shadow-lg drop-shadow-black/70 transition duration-300 motion-reduce:transition-none ${
          subject
            ? "translate-y-0 opacity-100 ease-out"
            : // Its own height and the gap above it: out past the top of the screen.
              "-translate-y-[calc(100%+2.5rem)] opacity-0 ease-in"
        }`}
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
              quality={90}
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
          </>
        )}
      </p>
    </div>
  );
}
