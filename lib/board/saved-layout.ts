import { useSyncExternalStore } from "react";
import {
  boardAddress,
  codeIn,
  unpackLayout,
  type CodeTables,
} from "@/lib/board/code";
import { writeLayout } from "@/lib/board/layout-text";
import { shownOf, stepFor } from "@/lib/board/shown";

const KEY = "guidebellum.board";
const listeners = new Set<() => void>();

/** The layout the browser has kept. Nothing where it has kept none. */
function stored(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    // Storage can be switched off. The address still holds the layout.
    return null;
  }
}

function tell(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
}

/** The code last read out of the address with its text, so each is unpacked once. */
let unpacked: { code: string; text: string | undefined } | undefined;

/** The text of the layout whose code the address has. Nothing if it has none that can be read. */
function inAddress(tables: CodeTables): string | undefined {
  const code = codeIn(window.location.pathname);
  if (code === undefined) return undefined;

  if (unpacked?.code !== code) {
    const layout = unpackLayout(code, tables);
    unpacked = { code, text: layout && writeLayout(layout) };
  }

  return unpacked.text;
}

/** The layout that was last on screen. */
let last: string | undefined;

/** The layout the address and the browser's storage call for. See `shownOf`. */
function read(tables: CodeTables): string {
  return shownOf({
    linked: inAddress(tables),
    hash: window.location.hash.slice(1),
    kept: stored(),
    last,
  });
}

/** Whether the address is still the board's. For a moment after a tab is picked it is the next page's. */
function onBoard(): boolean {
  return /^\/board(\/|$)/.test(window.location.pathname);
}

function show(code: string): void {
  if (!onBoard()) return;

  // `replaceState` and not a new entry: Back leaves the board in one step,
  // however many changes were made on it.
  window.history.replaceState(
    null,
    "",
    boardAddress(code) + window.location.search,
  );
}

/**
 * The board's layout as text. It lives in the page address as a code, which
 * makes every layout a link, and in the browser's storage, which brings the
 * last one back on a visit without one. Empty while the page is prerendered.
 */
export function useLayoutText(tables: CodeTables): string {
  return useSyncExternalStore(
    subscribe,
    () => read(tables),
    () => "",
  );
}

/**
 * Whether the layout is the browser's own yet. It is not while the page is
 * prerendered, nor on the first pass in the browser, which repeats that one.
 */
export function useIsLive(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/** Keeps a layout: in the browser's storage and, by its code, in the address. */
export function saveLayoutText(text: string, code: string): void {
  try {
    window.localStorage.setItem(KEY, text);
  } catch {
    // See `stored`.
  }
  last = text;
  show(code);
  tell();
}

/**
 * Puts the code of the layout on screen in the address and keeps nothing:
 * the board someone opened from a link does not replace the one they had
 * saved here. See `stepFor`.
 */
export function showInAddress(
  text: string,
  code: string,
  tables: CodeTables,
): void {
  if (!onBoard()) return;

  last = text;
  const step = stepFor({
    shown: read(tables),
    drawn: text,
    pathname: window.location.pathname,
    hash: window.location.hash,
    address: boardAddress(code),
  });

  if (step === "write") show(code);
  if (step !== "leave") tell();
}
