import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useLayoutEffect } from "react";
import type { CodeTables } from "@/lib/board/code";
import { ASKS } from "@/lib/board/planner-links";
import { showInAddress } from "@/lib/board/saved-layout";
import { isStrategyId } from "@/lib/strategies/rules";

/**
 * The strategy the board was opened from, which the address names after
 * `?strategy=`.
 */
export function useStrategyInAddress(): string | undefined {
  const asked = useSearchParams().get(ASKS.strategy);

  return asked && isStrategyId(asked) ? asked : undefined;
}

/** Takes a parameter that was acted on out of the address. */
function leaveOut(name: string) {
  const address = new URL(window.location.href);

  address.searchParams.delete(name);
  window.history.replaceState(
    null,
    "",
    address.pathname + address.search + address.hash,
  );
}

/**
 * Keeps a layout's code in the address where nothing else put it there: on a
 * visit that brought the layout from the browser's storage or from a link of
 * before there were codes, and when the header's tab for this page, which
 * leads to the bare address, is picked.
 *
 * It is only rendered in the browser. Reading the address while the page is
 * prerendered would hold the whole board back until a request came.
 */
export function AddressKeeper({
  text,
  code,
  tables,
}: {
  text: string;
  code: string;
  tables: CodeTables;
}) {
  const pathname = usePathname();

  useEffect(() => {
    showInAddress(text, code, tables);
  }, [text, code, tables, pathname]);

  return null;
}

/**
 * Opens the save dialog for someone who comes back from signing in. The way
 * back has `?save=1`, which is taken out of the address as it is read, or
 * every later visit to that address would ask for the dialog again.
 *
 * A board opened from a strategy waits for the server to say whose it is:
 * its author, who was signed out and took it for someone else's, is not asked
 * for a second strategy. See `saveOnReturn` in use-saving.ts.
 *
 * Like the one above, it is only rendered in the browser.
 */
export function SaveOnReturn({
  known,
  onSave,
}: {
  /** Whether the server has said whose the strategy in the address is. */
  known: boolean;
  onSave: () => void;
}) {
  const pathname = usePathname();
  const waits = useStrategyInAddress() !== undefined && !known;
  const save = useEffectEvent(onSave);

  useEffect(() => {
    if (waits) return;

    const { searchParams } = new URL(window.location.href);
    if (searchParams.get(ASKS.save) !== "1") return;

    leaveOut(ASKS.save);
    save();
  }, [pathname, waits]);

  return null;
}

/**
 * Wipes the board for someone who comes by New Strategy. The way there has
 * `?new=1`, which is taken out of the address as it is read, or every later
 * visit to that address would wipe the board again.
 *
 * It is done before the browser draws, so the board that was kept is not
 * seen first. Like the two above, it is only rendered in the browser.
 */
export function StartFresh({ onFresh }: { onFresh: () => void }) {
  const asked = useSearchParams().get(ASKS.fresh) === "1";
  const fresh = useEffectEvent(onFresh);

  useLayoutEffect(() => {
    // The address is read again, so a second run finds nothing left to wipe.
    if (!asked || !new URL(window.location.href).searchParams.has(ASKS.fresh))
      return;

    leaveOut(ASKS.fresh);
    fresh();
  }, [asked]);

  return null;
}
