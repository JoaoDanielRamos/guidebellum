"use client";

import {
  useId,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

// Below `lg` the tooltip is pinned to the bottom of the screen, where it
// cannot run off the edge of a narrow viewport.
const SHEET =
  "fixed inset-x-4 bottom-4 lg:absolute lg:inset-auto lg:w-max lg:max-w-88";

// Each tooltip stands a little off its trigger. Its ::before fills that gap,
// so a pointer on its way from the one to the other never leaves both.
const PLACEMENTS = {
  above: {
    trigger: "relative",
    tip: `${SHEET} lg:bottom-[calc(100%+0.5rem)] lg:left-0 lg:before:absolute lg:before:inset-x-0 lg:before:top-full lg:before:h-2.5`,
  },
  /**
   * As `above`, but reaching to the left, for one towards the right edge. It is
   * a little narrower, to clear the left edge as well.
   */
  aboveEnd: {
    trigger: "relative",
    tip: `${SHEET} lg:right-0 lg:max-w-80! lg:bottom-[calc(100%+0.5rem)] lg:before:absolute lg:before:inset-x-0 lg:before:top-full lg:before:h-2.5`,
  },
  /** Under the trigger, for one near the top of its page. */
  below: {
    trigger: "relative",
    tip: `${SHEET} lg:top-[calc(100%+0.5rem)] lg:left-0 lg:before:absolute lg:before:inset-x-0 lg:before:bottom-full lg:before:h-2.5`,
  },
  /** To the left of the trigger, for content in a right-hand column. */
  beside: {
    trigger: "relative",
    tip: `${SHEET} lg:top-0 lg:right-[calc(100%+0.75rem)] lg:before:absolute lg:before:inset-y-0 lg:before:left-full lg:before:w-3.5`,
  },
  /**
   * For triggers inside a positioned block: every tooltip opens above the
   * block at its full width, whichever trigger is hovered.
   */
  over: {
    trigger: "",
    tip: "absolute inset-x-0 bottom-[calc(100%+0.375rem)] before:absolute before:inset-x-0 before:top-full before:h-2",
  },
  /** As `over`, but opening below the block. */
  under: {
    trigger: "",
    tip: "absolute inset-x-0 top-[calc(100%+0.375rem)] before:absolute before:inset-x-0 before:bottom-full before:h-2",
  },
};

/**
 * How long a tooltip stays once the pointer has left its trigger, in
 * milliseconds: time to move onto the tooltip, which then holds it open. It
 * is longer where the tooltip is pinned to the bottom of the screen, which
 * can be a long way from its trigger.
 */
const LINGER = { near: 300, far: 1200 };

/** The trigger whose tooltip is staying on after the pointer left it or a tap opened it. */
let lingering: { trigger: HTMLElement; timer?: number } | undefined;
let isWatchingKeys = false;

function settle() {
  if (!lingering) return;

  window.clearTimeout(lingering.timer);
  delete lingering.trigger.dataset.lingering;
  lingering = undefined;
}

/** Escape puts away the tooltip that is showing, without the pointer or the focus having to move. */
function watchKeys() {
  if (isWatchingKeys) return;
  isWatchingKeys = true;

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;

      const showing = new Set(
        document.querySelectorAll<HTMLElement>(
          "[data-tooltip]:hover:not([data-dismissed]), [data-tooltip][data-lingering]",
        ),
      );
      const focused = document.activeElement;
      const withFocus = focused?.closest<HTMLElement>(
        "[data-tooltip]:not([data-dismissed])",
      );
      if (withFocus && focused?.matches(":focus-visible")) {
        showing.add(withFocus);
      }
      if (showing.size === 0) return;

      for (const trigger of showing) {
        // One that was only staying on needs no mark: it is gone for good.
        if (trigger.matches(":hover, :focus-within")) {
          trigger.dataset.dismissed = "";
        }
      }
      settle();
      // This Escape was for the tooltip. A menu behind it gets the next one.
      event.stopPropagation();
    },
    true,
  );
}

/** The hover styles count only where this is so, which leaves out phones. */
const canHover = () => window.matchMedia("(hover: hover)").matches;

/**
 * Where nothing hovers, a tap on a trigger shows its tooltip, and one on either
 * of them puts it away. A link or a button keeps its taps.
 */
function tap(event: MouseEvent) {
  const trigger = event.currentTarget as HTMLElement;
  const isShowing = trigger === lingering?.trigger;

  settle();
  if (isShowing || (event.target as Element).closest("a, button")) return;

  trigger.dataset.lingering = "";
  lingering = { trigger };
}

/** A tap anywhere else puts it away too. A scroll does not: it has no pointerup. */
function tapElsewhere(event: Event) {
  if (!lingering?.trigger.contains(event.target as Node)) settle();
}

function arrive(event: PointerEvent<HTMLElement>) {
  if (canHover()) {
    // One tooltip at a time: the one that was staying on makes way.
    settle();
  } else {
    // Adding these again changes nothing. The click is listened for on the
    // trigger itself, or a phone would give it to a link close by.
    event.currentTarget.addEventListener("click", tap);
    document.addEventListener("pointerup", tapElsewhere, true);
  }
  watchKeys();
}

function leave(event: PointerEvent<HTMLElement>) {
  const trigger = event.currentTarget;

  if ("dismissed" in trigger.dataset) {
    delete trigger.dataset.dismissed;
    return;
  }
  // A finger does not leave: its tooltip shows until it taps elsewhere.
  if (event.pointerType === "touch" || !canHover()) return;

  const tip = trigger.querySelector(':scope > [role="tooltip"]');
  const isFar = tip !== null && getComputedStyle(tip).position === "fixed";

  settle();
  trigger.dataset.lingering = "";
  lingering = {
    trigger,
    timer: window.setTimeout(settle, isFar ? LINGER.far : LINGER.near),
  };
}

function blur(event: FocusEvent<HTMLElement>) {
  delete event.currentTarget.dataset.dismissed;
}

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

/**
 * Wraps its children in a trigger that shows a tooltip on hover, focus or a tap.
 * The pointer can move onto the tooltip, which stays for as long as it is
 * there, and Escape puts it away.
 */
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
      data-tooltip=""
      tabIndex={focusable ? 0 : undefined}
      aria-describedby={focusable ? id : undefined}
      onPointerEnter={arrive}
      onPointerLeave={leave}
      onFocus={watchKeys}
      onBlur={blur}
      className={`group/tip ${trigger} ${className}`}
    >
      {children}
      <div
        id={id}
        role="tooltip"
        className={`invisible z-30 border border-edge bg-void px-3 py-2 text-left opacity-0 shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)] transition-opacity duration-150 group-hover/tip:visible group-hover/tip:opacity-100 group-focus-visible/tip:visible group-focus-visible/tip:opacity-100 group-has-focus-visible/tip:visible group-has-focus-visible/tip:opacity-100 group-data-lingering/tip:visible group-data-lingering/tip:opacity-100 group-data-dismissed/tip:invisible! group-data-dismissed/tip:opacity-0! motion-reduce:transition-none ${tip}`}
      >
        <p className="font-display text-sm text-ice">{title}</p>
        <div className="mt-1 text-base font-normal normal-case text-text">
          {content}
        </div>
      </div>
    </div>
  );
}
