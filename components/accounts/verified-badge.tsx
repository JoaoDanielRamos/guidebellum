import { frameStyles } from "@/components/ui/frame";
import { GameIcon } from "@/components/ui/icons";
import { NAME } from "@/lib/site/site";

export const VERIFIED_TIP = `Verified by ${NAME}`;

/**
 * The mark beside the name of a player the site has verified: someone known
 * in the community. It is made of words alone, so it can stand inside a
 * button, a link or a heading.
 */
export function VerifiedBadge({ className = "" }: { className?: string }) {
  return (
    <span
      title={VERIFIED_TIP}
      className={`${frameStyles({ shape: "mark", tone: "verified" })} inline-flex h-5 shrink-0 items-center gap-1 px-1.5 font-display text-[0.6rem] tracking-[0.12em] text-credit-soft ${className}`}
    >
      <GameIcon src="/ui/helmet.png" className="size-3" />
      <span aria-hidden="true">VERIFIED</span>
      <span className="sr-only">{VERIFIED_TIP}</span>
    </span>
  );
}
