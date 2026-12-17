import { frameStyles } from "@/components/ui/frame";

/** A button of the planner. */
export const BUTTON = `${frameStyles({ shape: "button", tone: "raised" })} px-4 py-1.5 font-display text-sm uppercase text-ice transition-colors hover:text-white aria-disabled:text-text-dim/50`;

/** The one that publishes, lit among the others. */
export const SAVE = `${frameStyles({ shape: "button", tone: "active" })} px-4 py-1.5 font-display text-sm uppercase text-white transition hover:brightness-125 aria-disabled:opacity-50 aria-disabled:hover:brightness-100`;

/** What cannot be undone. */
export const DANGER = `${frameStyles({ shape: "button", tone: "danger" })} px-4 py-1.5 font-display text-sm uppercase text-red-300 transition-colors hover:text-red-200`;

/** A small one, in the heading of a panel. */
export const SMALL = `${frameStyles({ shape: "button", tone: "raised" })} px-3 py-1 font-display text-[0.7rem] uppercase text-ice transition-colors hover:text-white`;

/** One of a row of choices, lit while it is the one chosen. */
export function choice(current: boolean): string {
  return `${frameStyles({
    shape: "button",
    tone: current ? "active" : "raised",
  })} px-4 py-1.5 font-display text-sm uppercase transition-colors ${
    current ? "text-white" : "text-text-dim hover:text-white"
  }`;
}
