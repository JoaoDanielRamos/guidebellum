"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { CostIcon, PlusIcon } from "@/components/ui/icons";

type OpenerProps = {
  label: string;
  /** Whether the list it opens is open. */
  open: boolean;
  onClick: () => void;
  ref: Ref<HTMLButtonElement>;
  /** Set where the squares beside the plus are the large ones. */
  large?: boolean;
  /** What is in the place already. A plus where there is nothing. */
  children?: ReactNode;
};

/**
 * The square that opens the list of what can go in a place: a plus the size
 * of an option, or the option that is there, which the list can change.
 */
export function Opener({
  label,
  open,
  onClick,
  ref,
  large = false,
  children,
}: OpenerProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={
        children
          ? "group/option block"
          : `grid shrink-0 place-items-center border border-edge bg-panel/70 text-sky transition-colors hover:border-edge-bright hover:text-white aria-expanded:border-edge-bright aria-expanded:bg-signal-deep aria-expanded:text-white ${large ? "size-14" : "size-9"}`
      }
    >
      {children ?? <PlusIcon className={large ? "size-5" : "size-4"} />}
    </button>
  );
}

type BoardPickerProps = {
  /** What the list is of. It heads the list. */
  label: string;
  /** Said beside the label, in plain letters. */
  note?: ReactNode;
  open: boolean;
  onClose: () => void;
  /** What opened it. Focus goes back there when it closes on Escape. */
  returnTo: RefObject<HTMLElement | null>;
  /** How wide it is. */
  className?: string;
  /** Where it hangs from the block it is in, where that is not under it. */
  place?: string;
  /** What stays under the list however far the list is scrolled. */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * Everything that can go in one place on the board planner, opened from a
 * plus: a list that hangs under the block the plus is in, at its right edge.
 * Escape closes it, and so does a click or a move of focus to anywhere else.
 */
export function BoardPicker({
  label,
  note,
  open,
  onClose,
  returnTo,
  className = "",
  place = "top-[calc(100%+0.375rem)] right-0",
  footer,
  children,
}: BoardPickerProps) {
  const panel = useRef<HTMLDivElement>(null);

  const close = useEffectEvent((back: boolean) => {
    onClose();
    if (back) returnTo.current?.focus();
  });

  useEffect(() => {
    if (!open) return;

    // Focus goes into the list, to what is picked there if anything is. The
    // page moves no further than it takes to show the list whole: left to
    // itself, focus would carry the page past what opened the list.
    const first =
      panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      panel.current?.querySelector<HTMLElement>("button");
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "nearest" });
    panel.current?.scrollIntoView({ block: "nearest" });

    const isInside = (target: EventTarget | null) =>
      target instanceof Node &&
      (panel.current?.contains(target) || returnTo.current?.contains(target));

    const onKey = (event: KeyboardEvent) => {
      // The planner listens for its shortcuts on the window. A key pressed
      // while a list is open is for the list, so it stops here: Delete does
      // not take the squad off the board from under it.
      event.stopPropagation();
      if (event.key === "Escape") close(true);
    };
    const onElsewhere = (event: Event) => {
      if (!isInside(event.target)) close(false);
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onElsewhere, true);
    document.addEventListener("focusin", onElsewhere);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onElsewhere, true);
      document.removeEventListener("focusin", onElsewhere);
    };
  }, [open, returnTo]);

  if (!open) return null;

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={label}
      className={`absolute z-10 max-w-full border border-edge-bright bg-void p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_0.75rem_2.5rem_0.25rem_rgb(0_0_0/0.8)] ${place} ${className}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="font-display text-sm tracking-wide text-white uppercase">
          {label}
        </p>
        {note && <p className="text-base text-text-dim">{note}</p>}
      </div>
      {/* A long list scrolls inside itself: the block it hangs from does not
          move with the page. */}
      <div className="mt-2 max-h-[45dvh] overflow-y-auto lg:max-h-[60dvh]">
        {children}
      </div>
      {footer}
    </div>
  );
}

/** What a card costs, as the game writes it beside the card. */
export function Price({ cost }: { cost: number }) {
  return cost === 0 ? (
    <span className="text-sm text-credit-soft">Free</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-sm text-credit-soft tabular-nums">
      <CostIcon className="size-3.5" />
      {cost}
    </span>
  );
}
