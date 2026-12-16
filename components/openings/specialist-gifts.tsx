import { SquadPicture } from "@/components/openings/squad-picture";
import { Artwork } from "@/components/ui/artwork";
import { ICON_GROUND } from "@/components/ui/icon-ground";
import { Tooltip } from "@/components/ui/tooltip";
import type { Gift } from "@/lib/game/openings";

const NAME = "font-display text-sm leading-tight text-ice";
const WHEN = "text-base leading-tight text-text-dim";
const ABOUT = "text-base leading-tight text-text";

const rounds = (count: number) =>
  `${count} ${count === 1 ? "round" : "rounds"}`;

/** One thing a specialist hands out: its picture, its name, the round it comes in and what it is. */
function GiftRow({ gift }: { gift: Gift }) {
  if (gift.kind === "items") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <ul className="flex gap-1.5">
          {gift.items.map((item) => (
            <li key={item.id}>
              <Tooltip
                title={item.name}
                content={item.description}
                className="block size-13 bg-row p-1.5"
              >
                <Artwork
                  src={item.icon}
                  alt={item.name}
                  width={128}
                  height={128}
                  sizes="2.5rem"
                  className="size-full"
                />
              </Tooltip>
            </li>
          ))}
        </ul>
        <p className={`${WHEN} max-w-[16ch]`}>One at random, every round</p>
      </div>
    );
  }

  if (gift.kind === "unit") {
    return (
      <div className="flex items-center gap-3">
        <SquadPicture unit={gift.unit} count={1} linked />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className={NAME}>{gift.unit.name}</p>
          <p className={WHEN}>
            Rank {gift.rank} · Free on round {gift.round}
          </p>
          <p className={ABOUT}>{gift.unit.subname}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className={`size-16 shrink-0 p-2 ${ICON_GROUND.glyph.ground}`}>
        <Artwork
          src={gift.icon}
          alt=""
          width={244}
          height={244}
          sizes="3rem"
          className="size-full object-contain"
        />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className={NAME}>{gift.name}</p>
        <p className={WHEN}>
          Free on round {gift.round}
          {gift.cooldown && ` · Cooldown: ${rounds(gift.cooldown)}`}
        </p>
        <p className={ABOUT}>{gift.description}</p>
      </div>
    </div>
  );
}

type SpecialistGiftsProps = {
  gifts: Gift[];
  className?: string;
};

/**
 * What a specialist hands out during the match: a power, a squad or items.
 * The specialist's description only names them, so each is shown here with
 * what it is.
 */
export function SpecialistGifts({
  gifts,
  className = "",
}: SpecialistGiftsProps) {
  if (gifts.length === 0) return null;

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      <p className="text-text-dim">Gives</p>
      <ul className="flex flex-col gap-2.5">
        {gifts.map((gift, place) => (
          <li key={place}>
            <GiftRow gift={gift} />
          </li>
        ))}
      </ul>
    </div>
  );
}
