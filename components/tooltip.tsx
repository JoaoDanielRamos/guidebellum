"use client";

import { useId, type ReactNode } from "react";

// Below `lg` the tooltip is pinned to the bottom of the screen, where it
// cannot run off the edge of a narrow viewport.
const SHEET =
  "fixed inset-x-4 bottom-4 lg:absolute lg:inset-auto lg:w-max lg:max-w-88";

const PLACEMENTS = {
  above: {
    trigger: "relative",
    tip: `${SHEET} lg:bottom-[calc(100%+0.5rem)] lg:left-0`,
  },
  /** To the left of the trigger, for content in a right-hand column. */
  beside: {
    trigger: "relative",
    tip: `${SHEET} lg:top-0 lg:right-[calc(100%+0.75rem)]`,
  },
  /**
   * For triggers inside a positioned block: every tooltip opens above the
   * block at its full width, whichever trigger is hovered.
   */
  over: {
    trigger: "",
    tip: "absolute inset-x-0 bottom-[calc(100%+0.375rem)]",
  },
};

type TooltipProps = {
  title: string;
  content: ReactNode;
  placement?: keyof typeof PLACEMENTS;
  /**
   * Set to false where many triggers repeat information available elsewhere,
   * or where the children take the focus themselves.
   */
  focusable?: boolean;
  className?: string;
  children: ReactNode;
};

/** Wraps its children in a trigger that shows a tooltip on hover and focus. */
export function Tooltip({
  title,
  content,
  placement = "above",
  focusable = true,
  className = "",
  children,
}: TooltipProps) {
  const { trigger, tip } = PLACEMENTS[placement];
  // Pages the visitor has left stay in the document, hidden, so an id written
  // by hand could match a tooltip on one of them. This is a Client Component
  // because only there is useId unique across pages.
  const id = useId();

  return (
    <div
      tabIndex={focusable ? 0 : undefined}
      aria-describedby={focusable ? id : undefined}
      className={`group/tip ${trigger} ${className}`}
    >
      {children}
      <div
        id={id}
        role="tooltip"
        className={`pointer-events-none invisible z-30 border border-edge bg-void px-3 py-2 text-left opacity-0 shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)] transition-opacity duration-150 group-hover/tip:visible group-hover/tip:opacity-100 group-focus-visible/tip:visible group-focus-visible/tip:opacity-100 group-has-focus-visible/tip:visible group-has-focus-visible/tip:opacity-100 motion-reduce:transition-none ${tip}`}
      >
        <p className="font-display text-sm text-ice">{title}</p>
        <div className="mt-1 text-base font-normal normal-case text-text">
          {content}
        </div>
      </div>
    </div>
  );
}
