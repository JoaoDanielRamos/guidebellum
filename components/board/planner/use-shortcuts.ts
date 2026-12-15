import { useEffect, useEffectEvent, type RefObject } from "react";
import type { Hand } from "./use-hand";

const STEPS: Record<string, [number, number]> = {
  arrowleft: [-1, 0],
  arrowright: [1, 0],
  arrowup: [0, -1],
  arrowdown: [0, 1],
};

type ShortcutOptions = {
  hand: Hand;
  canUndo: boolean;
  /** Whether the board has no squads. */
  empty: boolean;
  /** The board, and the controls of the squad that is picked. */
  stage: RefObject<HTMLDivElement | null>;
  tray: RefObject<HTMLDivElement | null>;
};

/** The keys that work wherever the focus is on the page. */
export function useShortcuts({
  hand,
  canUndo,
  empty,
  stage,
  tray,
}: ShortcutOptions) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    // A dialog over the page takes every key.
    if (document.querySelector("dialog:modal")) return;

    const key = event.key.toLowerCase();

    if (event.metaKey || event.ctrlKey) {
      if (key === "z" && canUndo) {
        event.preventDefault();
        hand.undo();
      } else if (key === "a" && !empty) {
        // In a field to type in, it still selects what was typed.
        if (
          document.activeElement?.closest("input, textarea, [contenteditable]")
        ) {
          return;
        }
        event.preventDefault();
        hand.selectAll();
      }
      return;
    }
    if (event.altKey) return;

    const holdsSquads = hand.group.length > 0;

    if (key === "escape") {
      // From a squad's controls, Escape goes back to the squad. From those
      // of a unit being set down, it stops setting it down.
      if (!hand.armed && tray.current?.contains(document.activeElement)) {
        stage.current
          ?.querySelector<HTMLElement>('[aria-pressed="true"]')
          ?.focus();
        return;
      }
      hand.letGo();
    } else if (key === "r" || key === "t") {
      hand.turn();
    } else if (holdsSquads && (key === "delete" || key === "backspace")) {
      event.preventDefault();
      hand.remove();
    } else if (holdsSquads && STEPS[key]) {
      event.preventDefault();
      hand.step(STEPS[key]);
    }
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
