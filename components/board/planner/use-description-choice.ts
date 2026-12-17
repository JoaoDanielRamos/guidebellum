import { useSyncExternalStore } from "react";

/** Whether the description was last shown or hidden, at whatever width. */
export type DescriptionChoice = "shown" | "hidden";

const KEY = "guidebellum.description";
const listeners = new Set<() => void>();

/** What was chosen, which the browser's storage is read for once. */
let choice: DescriptionChoice | null | undefined;

function stored(): DescriptionChoice | null {
  try {
    const kept = window.localStorage.getItem(KEY);
    return kept === "shown" || kept === "hidden" ? kept : null;
  } catch {
    // Storage can be switched off. The choice then lasts as long as the page.
    return null;
  }
}

function read(): DescriptionChoice | null {
  return (choice ??= stored());
}

function choose(next: DescriptionChoice): void {
  choice = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // See `stored`.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Whether the visitor hid the description or had it shown, and the way to
 * change it. With nothing chosen, as on the prerendered page, each width has
 * a default of its own. See `SHOWS` in description-panel.tsx.
 */
export function useDescriptionChoice(): [
  DescriptionChoice | null,
  (next: DescriptionChoice) => void,
] {
  return [useSyncExternalStore(subscribe, read, () => null), choose];
}
