import Link from "next/link";
import { VERIFIED_TIP } from "@/components/accounts/verified-badge";
import { frameStyles } from "@/components/ui/frame";
import { GameIcon } from "@/components/ui/icons";

const SIZES = {
  /** On a card, and inside a sentence. */
  small: {
    plate: "h-7 pr-3 pl-9.25 text-sm",
    cell: "w-7",
    helmet: "size-4.5",
    plain: "min-h-7 text-base",
  },
  /** Under a strategy's title. */
  large: {
    plate: "h-8 pr-3.5 pl-10.75 text-base",
    cell: "w-8",
    helmet: "size-5.25",
    plain: "min-h-8 text-lg",
  },
};

type PlayerNameProps = {
  player: { displayUsername: string; verified: boolean };
  size?: keyof typeof SIZES;
};

/**
 * Whose a strategy is, as a link to their page. The name of a player the site
 * has verified stands on an orange plate with the game's helmet at its left end.
 */
export function PlayerName({ player, size = "small" }: PlayerNameProps) {
  const { displayUsername, verified } = player;
  const { plate, cell, helmet, plain } = SIZES[size];

  return (
    <Link
      href={`/players/${displayUsername}`}
      prefetch={false}
      title={verified ? VERIFIED_TIP : undefined}
      className={`inline-flex max-w-full items-center font-display ${
        verified
          ? `${frameStyles({ shape: "button", tone: "verified" })} text-white hover:after:from-credit/50 hover:after:to-credit/30 ${plate}`
          : `text-sky underline-offset-4 hover:underline ${plain}`
      }`}
    >
      {verified && (
        // Out of the flow, so the plate sits in a sentence by its name.
        <span
          className={`absolute inset-y-0 left-0 grid place-items-center bg-credit text-void [clip-path:polygon(0.5rem_0,100%_0,100%_100%,0_100%,0_0.5rem)] ${cell}`}
        >
          <GameIcon src="/ui/helmet.png" className={helmet} />
        </span>
      )}
      <span className="truncate">{displayUsername}</span>
      {verified && <span className="sr-only">{VERIFIED_TIP}</span>}
    </Link>
  );
}
