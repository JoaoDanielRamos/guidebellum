const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The largest unit a gap is told in, from the gap that reaches it. */
const STEPS: { from: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { from: 365 * DAY, unit: "year" },
  { from: 30 * DAY, unit: "month" },
  { from: 7 * DAY, unit: "week" },
  { from: DAY, unit: "day" },
  { from: HOUR, unit: "hour" },
  { from: MINUTE, unit: "minute" },
];

const words = new Intl.RelativeTimeFormat("en", { numeric: "always" });
const dates = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

/**
 * How long ago a moment was, in whole units of the largest one it fills, as
 * in "3 hours ago" and "1 week ago". Under a minute, and for a clock that
 * runs behind the server's, it is "just now".
 */
export function timeAgo(then: Date, now: Date): string {
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
  const step = STEPS.find(({ from }) => seconds >= from);

  if (!step) return "just now";

  return words.format(-Math.floor(seconds / step.from), step.unit);
}

const months = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** The day of a moment, the same wherever it is read, as in "Dec 8, 2026". */
export function dayOf(then: Date): string {
  return dates.format(then);
}

/**
 * The month of a moment, the same wherever it is read, as in "December 2026".
 */
export function monthOf(then: Date): string {
  return months.format(then);
}
