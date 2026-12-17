"use client";

import { useSyncExternalStore } from "react";
import type { TitleAndDescription } from "@/lib/strategies/rules";

/**
 * The title and the description that are typed and not saved yet. They are
 * kept in the browser, as the board is, so they outlast a page loaded again
 * and the way to the sign-in page and back. There is one at a time: of a new
 * board, or of the strategy a board was opened from, by its id.
 */
type Draft = TitleAndDescription & { strategy?: string };

const KEY = "guidebellum.draft";
const listeners = new Set<() => void>();

/** What this page has, which the browser's storage is read for once. */
let draft: Draft | null | undefined;

function stored(): Draft | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return typeof kept?.title === "string" &&
      typeof kept.description === "string"
      ? kept
      : null;
  } catch {
    // Storage can be switched off. The page still has what is typed on it.
    return null;
  }
}

function read(): Draft | null {
  return (draft ??= stored());
}

function write(next: Draft | null): void {
  draft = next;
  try {
    if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
    else window.localStorage.removeItem(KEY);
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
 * Lets go of what was typed for a strategy, or for a new board. Given the
 * words that were `saved`, it keeps the ones typed since.
 */
export function dropDraft(
  strategy?: string,
  saved?: TitleAndDescription,
): void {
  const kept = read();
  if (kept?.strategy !== strategy) return;

  if (
    !saved ||
    (kept?.title === saved.title && kept.description === saved.description)
  ) {
    write(null);
  }
}

/** Takes away what was typed for a new board, to be put back by `putBack`. */
export function takeAway(): TitleAndDescription | undefined {
  const taken = read();
  if (!taken || taken.strategy !== undefined) return undefined;

  write(null);
  return taken;
}

/** Puts back what `takeAway` took, unless something was typed since. */
export function putBack(taken: TitleAndDescription): void {
  if (!read()) write(taken);
}

/**
 * The title and the description of a strategy, or of a new board, as they
 * stand: the ones typed for it, or else the `saved` ones. The second answer
 * keeps what is typed.
 */
export function useDraft(
  strategy: string | undefined,
  saved: TitleAndDescription,
): [TitleAndDescription, (typed: TitleAndDescription) => void] {
  const found = useSyncExternalStore(subscribe, read, () => null);

  return [
    found && found.strategy === strategy ? found : saved,
    ({ title, description }) => {
      // What is typed back to what is saved is no draft.
      if (title === saved.title && description === saved.description) {
        dropDraft(strategy);
      } else write({ title, description, strategy });
    },
  ];
}
