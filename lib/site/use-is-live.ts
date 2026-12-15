import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * Whether the page is the browser's own by now. It is not while the page is
 * prerendered, nor while the browser takes the prerendered page over, which
 * has to come out the same as it was sent.
 */
export function useIsLive(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
