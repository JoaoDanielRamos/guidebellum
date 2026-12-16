"use client";

import { useSyncExternalStore } from "react";
import { dayOf, timeAgo } from "@/lib/site/time-ago";

/** The words are worked out again each minute, for a page left open. */
function everyMinute(tick: () => void): () => void {
  const timer = window.setInterval(tick, 60_000);
  return () => window.clearInterval(timer);
}

type TimeAgoProps = {
  /** The moment, as the server wrote it. */
  at: string;
  className?: string;
};

/**
 * When something happened, as in "2 days ago". A page that is kept as it is
 * for a long time cannot count the days itself, so it holds the date, and
 * the browser puts it in these words once the page is open.
 */
export function TimeAgo({ at, className }: TimeAgoProps) {
  const day = dayOf(new Date(at));
  const ago = useSyncExternalStore(
    everyMinute,
    () => timeAgo(new Date(at), new Date()),
    () => undefined,
  );

  return (
    <time dateTime={at} title={day} className={className}>
      {ago ?? day}
    </time>
  );
}
