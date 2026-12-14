import { useMemo, useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * What follows the "?" in the page's address. Only the browser knows it, so
 * a page built ahead of time is first drawn without it, the same for every
 * address, and takes it in once it is on screen.
 */
export function useQuery(): URLSearchParams {
  const search = useSyncExternalStore(
    never,
    () => window.location.search,
    () => "",
  );

  return useMemo(() => new URLSearchParams(search), [search]);
}
