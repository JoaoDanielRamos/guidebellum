import {
  type FocusEvent,
  type ToggleEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

/** One thing a menu offers, a link or a button. */
export const MENU_ITEM =
  "block w-full px-4 py-2 text-left text-lg hover:bg-panel hover:text-white";

/**
 * The box of a menu, which is pinned to the screen. It takes a width. A
 * browser without popovers, such as Safari before 17, keeps it out of sight,
 * where it would otherwise lie open over the page for good.
 */
export const MENU_PANEL =
  "fixed inset-auto m-0 overflow-visible border-0 bg-transparent p-0 text-text drop-shadow-[0_0.75rem_1.5rem_rgb(0_0_0/0.6)] not-open:hidden";

/**
 * A menu under its button and against its right edge, in the browser's own
 * popover: it lies over the whole page, where nothing can cut it off, closes
 * on Escape or a press elsewhere, and comes right after its button for the
 * keyboard. It also closes when the page scrolls, when the window changes
 * size, and when the keyboard moves on.
 *
 * What comes back is spread on the button and on the box, which follows the
 * button in the page.
 */
export function usePopoverMenu() {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // The menu is pinned to the screen and its button is not, so it does not
  // outlast a scroll or a change of the window's size.
  useEffect(() => {
    if (!open) return;

    const close = () => panel.current?.hidePopover();
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const close = () => panel.current?.hidePopover();

  // Moving on with the keyboard puts the menu away, as a press elsewhere does.
  function leave(event: FocusEvent) {
    const to = event.relatedTarget;
    if (!(to instanceof Node)) return;
    if (to !== button.current && !panel.current?.contains(to)) close();
  }

  return {
    open,
    close,
    button: {
      ref: button,
      popoverTarget: id,
      "aria-expanded": open,
      onBlur: leave,
    },
    panel: {
      ref: panel,
      id,
      popover: "auto" as const,
      onBlur: leave,
      onBeforeToggle(event: ToggleEvent<HTMLDivElement>) {
        if (event.newState !== "open" || !button.current) return;

        const box = button.current.getBoundingClientRect();
        const menu = event.currentTarget;
        menu.style.top = `${box.bottom + 8}px`;
        menu.style.right = `${document.documentElement.clientWidth - box.right}px`;
      },
      onToggle(event: ToggleEvent<HTMLDivElement>) {
        setOpen(event.newState === "open");
      },
    },
  };
}
