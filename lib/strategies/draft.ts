"use client";

import { useSyncExternalStore } from "react";
import type { TitleAndDescription } from "@/lib/strategies/rules";

/**
 * The title and the description that are typed and not saved yet. They are
 * kept in the browser, as the board is, so they outlast a page loaded again
 * and the way to the sign-in page and back.
 */
type Draft = TitleAndDescription & { strategy?: string };

/**
 * There can be two: one of a new board, and one of the strategy a board was
 * opened from, by its id. So a word changed in a strategy never costs the
 * words of a new one. Another strategy's take the place of the second.
 */
const NEW = "guidebellum.draft";
const OPENED = "guidebellum.draft.opened";

const keyOf = (strategy?: string) => (strategy === undefined ? NEW : OPENED);

const listeners = new Set<() => void>();

/** What this page has, which the browser's storage is read for once. */
const drafts = new Map<string, Draft>();

function stored(key: string): Draft | null {
  try {
    const kept = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return typeof kept?.title === "string" &&
      typeof kept.description === "string"
      ? kept
      : null;
  } catch {
    // Storage can be switched off. The page still has what is typed on it.
    return null;
  }
}

function read(key: string): Draft | null {
  const kept = drafts.get(key) ?? stored(key);
  if (kept) drafts.set(key, kept);
  return kept;
}

function write(key: string, next: Draft | null): void {
  if (next) drafts.set(key, next);
  else drafts.delete(key);
  try {
    if (next) window.localStorage.setItem(key, JSON.stringify(next));
    else window.localStorage.removeItem(key);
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
  const key = keyOf(strategy);
  const kept = read(key);
  if (kept?.strategy !== strategy) return;

  if (
    !saved ||
    (kept?.title === saved.title && kept.description === saved.description)
  ) {
    write(key, null);
  }
}

/** Takes away what was typed for a new board, to be put back by `putBack`. */
export function takeAway(): TitleAndDescription | undefined {
  const taken = read(NEW);
  if (!taken) return undefined;

  write(NEW, null);
  return taken;
}

/** Puts back what `takeAway` took, unless something was typed since. */
export function putBack(taken: TitleAndDescription): void {
  if (!read(NEW)) write(NEW, taken);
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
  const key = keyOf(strategy);
  const found = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );

  return [
    found && found.strategy === strategy ? found : saved,
    ({ title, description }) => {
      // What is typed back to what is saved is no draft.
      if (title === saved.title && description === saved.description) {
        dropDraft(strategy);
      } else write(key, { title, description, strategy });
    },
  ];
}
