import type { ReactNode } from "react";
import { frameStyles } from "@/components/ui/frame";
import {
  ChevronDownIcon,
  ChevronsIcon,
  UpDownIcon,
} from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import {
  gameUpdate,
  type UnitChange,
  type ChangeEffect,
  type UnitChanges,
} from "@/lib/game/game-update";

// Better and worse, in the colours the rest of the site gives them.
const UP = "text-sky";
const DOWN = "text-credit-soft";

const VERDICTS: Record<
  UnitChanges["verdict"],
  { label: string; icon: ReactNode }
> = {
  buffed: {
    label: "Buffed",
    icon: <ChevronsIcon className={`size-5 rotate-90 ${UP}`} />,
  },
  nerfed: {
    label: "Nerfed",
    icon: <ChevronsIcon className={`size-5 -rotate-90 ${DOWN}`} />,
  },
  balanced: {
    label: "Rebalanced",
    icon: <UpDownIcon className="size-5" up={UP} down={DOWN} />,
  },
};

const EFFECTS: Record<ChangeEffect, { label: string; icon: ReactNode }> = {
  buff: {
    label: "Buff",
    icon: <ChevronDownIcon className={`size-3 rotate-180 ${UP}`} />,
  },
  nerf: {
    label: "Nerf",
    icon: <ChevronDownIcon className={`size-3 ${DOWN}`} />,
  },
  mixed: {
    label: "Change",
    icon: <UpDownIcon className="size-3" up={UP} down={DOWN} />,
  },
};

/** Changes that follow one another on the same tech, under its name once. */
function byTech(changes: UnitChange[]) {
  const groups: { tech?: string; changes: UnitChange[] }[] = [];

  for (const change of changes) {
    const last = groups.at(-1);
    if (last && last.tech === change.tech) last.changes.push(change);
    else groups.push({ tech: change.tech, changes: [change] });
  }

  return groups;
}

type UpdateMarkProps = UnitChanges & {
  /**
   * Where the tooltip opens: `under` the mark at the width of the artwork, for
   * a card among others, or `below` it at its own width, for artwork that
   * stands alone.
   */
  placement?: "under" | "below";
};

/**
 * The mark on a unit the last update changed: which way it went, and on hover
 * or focus what changed. It sits in the cut corner of the unit's artwork.
 */
export function UpdateMark({
  verdict,
  changes,
  placement = "under",
}: UpdateMarkProps) {
  const { label, icon } = VERDICTS[verdict];

  return (
    // The artwork's corner is cut by a share of its width, so the mark stands
    // in from the corner by a share of that width too, and sits as far inside
    // the cut on artwork of any size. Padding is used for it because a
    // percentage there is of the width in both directions. The pointer goes
    // through to the artwork, and only the mark itself takes it.
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 pt-[calc(5.3%-1px)] pr-2 pl-[calc(5.3%-1px)]">
      {/* This gives a tooltip `under` the mark its width. */}
      <div className="relative">
        <Tooltip
          // The update's name stays on one line.
          title={`${label} in ${gameUpdate.name.replaceAll(" ", "\u00a0")}`}
          content={
            <ul className="flex flex-col gap-1.5">
              {byTech(changes).map((group, index) => (
                <li key={index}>
                  {group.tech && <p className="text-text-dim">{group.tech}</p>}
                  <ul>
                    {group.changes.map((change, index) => (
                      <li key={index} className="flex gap-1.5">
                        <span className="mt-1.5 shrink-0">
                          {EFFECTS[change.effect].icon}
                        </span>
                        <p>
                          <span className="sr-only">
                            {EFFECTS[change.effect].label}:{" "}
                          </span>
                          {change.what}
                          {change.was && change.now && (
                            <>
                              {" "}
                              <span className="whitespace-nowrap">
                                {change.was} <span aria-hidden="true">→</span>
                                <span className="sr-only">to</span> {change.now}
                              </span>
                            </>
                          )}
                        </p>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          }
          placement={placement}
          className="pointer-events-auto w-fit"
        >
          <span
            className={`${frameStyles({ shape: "mark" })} grid size-8 place-items-center transition-colors group-hover/tip:before:bg-edge-bright`}
          >
            {icon}
            <span className="sr-only">{label}</span>
          </span>
        </Tooltip>
      </div>
    </div>
  );
}
