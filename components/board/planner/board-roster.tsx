"use client";

import { useRef } from "react";
import { Artwork } from "@/components/ui/artwork";
import type { BoardUnit } from "@/lib/board/types";

type BoardRosterProps = {
  units: BoardUnit[];
  /** The slug of the unit being set down. */
  armedSlug?: string;
  /** Picks a unit up to set it down with the pointer, or puts it back. */
  onToggle: (slug: string) => void;
  /** Sets one squad of a unit down without a pointer. */
  onDrop: (slug: string) => void;
};

/** Every unit, to pick up and set down on the board. */
export function BoardRoster({
  units,
  armedSlug,
  onToggle,
  onDrop,
}: BoardRosterProps) {
  // A mouse picks a unit up as it is pressed, so the unit can be dragged to
  // the board in one go. The click that ends such a press must not undo it.
  const pressed = useRef(false);

  return (
    <ul className="grid auto-cols-[4.25rem] grid-flow-col gap-x-3 overflow-x-auto pb-2 lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-3 lg:gap-y-3 min-[115rem]:grid-cols-4 min-[115rem]:gap-x-2.5 lg:overflow-visible lg:pb-0">
      {units.map((unit, index) => (
        <li key={unit.slug}>
          <button
            type="button"
            aria-pressed={unit.slug === armedSlug}
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse" || event.button !== 0) return;
              pressed.current = true;
              onToggle(unit.slug);
            }}
            onPointerLeave={() => {
              pressed.current = false;
            }}
            onClick={(event) => {
              if (pressed.current) {
                pressed.current = false;
              } else if (event.detail === 0) {
                onDrop(unit.slug);
              } else {
                onToggle(unit.slug);
              }
            }}
            className="group/unit flex w-full flex-col items-center gap-1 text-center"
          >
            <Artwork
              src={unit.thumbnail}
              boxed
              alt=""
              width={174}
              height={174}
              sizes="5rem"
              // The first rows are on screen as the page opens.
              loading={index < 12 ? "eager" : "lazy"}
              draggable={false}
              className="aspect-square h-auto w-full border border-edge bg-void object-cover transition-colors group-hover/unit:border-edge-bright group-aria-pressed/unit:border-edge-bright group-aria-pressed/unit:outline-2 group-aria-pressed/unit:outline-edge-bright"
            />
            {/* Smaller in four columns, where long names would touch. */}
            <span className="text-base leading-tight text-text group-aria-pressed/unit:text-white min-[115rem]:text-sm">
              {unit.name}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
