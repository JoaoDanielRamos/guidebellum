import Link from "next/link";
import { frameStyles } from "@/components/ui/frame";
import { NEW_BOARD_LINK } from "@/lib/board/planner-links";

/** The look the link shares with the buttons beside it on the list. */
export const PILL =
  "px-4 py-1.5 font-display text-sm uppercase transition duration-150 hover:brightness-125";

/**
 * The link to the planner, where a strategy starts. It asks for an empty
 * board: left to itself the planner brings back the last one that was on it.
 */
export function NewStrategyLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href={NEW_BOARD_LINK}
      className={`${frameStyles({ shape: "button", tone: "active" })} ${PILL} text-white ${className}`}
    >
      + New Strategy
    </Link>
  );
}
