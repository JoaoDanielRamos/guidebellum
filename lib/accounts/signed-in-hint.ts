import { useSyncExternalStore } from "react";
import { HINT_COOKIE } from "@/lib/accounts/rules";

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether the browser carries the mark that someone signed in here. */
function hinted(): boolean {
  return document.cookie.split("; ").includes(`${HINT_COOKIE}=1`);
}

/**
 * Whether it is worth asking who is signed in. A visitor without the mark is
 * never asked about, so the pages they open send nothing to the sign-in
 * endpoints. A page built ahead of time is drawn as for a visitor without it.
 */
export function useSignedInHint(): boolean {
  return useSyncExternalStore(subscribe, hinted, () => false);
}

/** Drops the mark, once asking found nobody signed in. */
export function forgetHint(): void {
  document.cookie = `${HINT_COOKIE}=; Max-Age=0; Path=/`;
  for (const listener of listeners) listener();
}
