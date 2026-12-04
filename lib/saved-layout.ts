import { useSyncExternalStore } from "react";

const KEY = "guidebellum.board";
const listeners = new Set<() => void>();

function stored(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    // Storage can be switched off. The address still holds the layout.
    return "";
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("hashchange", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", listener);
  };
}

/** A layout in the address wins, so a link opens the board it was copied from. */
function read(): string {
  return window.location.hash.slice(1) || stored();
}

/**
 * The board's layout as text. It lives in the page address, which makes every
 * layout a link, and in the browser's storage, which brings the last one back
 * on a visit without one. Empty while the page is prerendered.
 */
export function useLayoutText(): string {
  return useSyncExternalStore(subscribe, read, () => "");
}

export function saveLayoutText(text: string): void {
  try {
    window.localStorage.setItem(KEY, text);
  } catch {
    // See `stored`.
  }
  window.history.replaceState(null, "", `#${text}`);
  for (const listener of listeners) listener();
}
