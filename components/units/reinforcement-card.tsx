import Image from "next/image";
import { Artwork } from "@/components/ui/artwork";
import { CostIcon } from "@/components/ui/icons";
import type {
  Reinforcement,
  ReinforcementCategory,
} from "@/lib/game/reinforcements";

/*
 * The card the game deals a reinforcement on, laid out as the game lays it
 * out: every length here is one the game's own card holds, in the game's
 * units, and `--u` is one of those units. The card is 282.311 of them wide
 * and 433.067 high, whatever is written on it.
 */

/** The game has a back for each kind of card, and colours each by the card's level. */
const BACKS: Record<ReinforcementCategory, string> = {
  power: "power",
  equipment: "item",
  unit: "unit",
  army: "plain",
  support: "plain",
};

/**
 * What the game multiplies a unit's picture by, for each level of the card.
 * These are the four colours a player knows the levels by.
 */
export const UNIT_TINTS = {
  1: "#67739c",
  2: "#5b9eef",
  3: "#e3ab3b",
  4: "#f15151",
};

/** A piece that sits at a fixed place on the card. */
const PIECE = "absolute max-w-none";

/** The lines under the description: a power's cooldown, as its card in the game states it, and the rounds a card is limited to. */
function getNotes({ cooldown, rounds }: Reinforcement): string[] {
  const notes = [];

  if (cooldown) {
    notes.push(`Cooldown: ${cooldown} ${cooldown === 1 ? "round" : "rounds"}`);
  }
  if (rounds?.from) notes.push(`Offered from round ${rounds.from}`);
  if (rounds?.until) notes.push(`Offered until round ${rounds.until}`);

  return notes;
}

/**
 * The tints of the unit cards, for the page to hold once: a filter that
 * multiplies a picture by the level's colour, as the game does when it draws
 * one.
 */
export function ReinforcementCardTints() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <defs>
        {Object.entries(UNIT_TINTS).map(([tier, colour]) => {
          const [red, green, blue] = [1, 3, 5].map(
            (at) => parseInt(colour.slice(at, at + 2), 16) / 255,
          );

          return (
            <filter
              key={tier}
              id={`card-tint-${tier}`}
              colorInterpolationFilters="sRGB"
            >
              <feColorMatrix
                type="matrix"
                values={`${red} 0 0 0 0 0 ${green} 0 0 0 0 0 ${blue} 0 0 0 0 0 1 0`}
              />
            </filter>
          );
        })}
      </defs>
    </svg>
  );
}

function Picture({ reinforcement }: { reinforcement: Reinforcement }) {
  if (reinforcement.painted) {
    return (
      <Artwork
        src={reinforcement.art}
        alt=""
        width={324}
        height={394}
        sizes="17rem"
        className={`${PIECE} top-[calc(var(--u)*29.533)] left-[calc(var(--u)*10.856)] h-[calc(var(--u)*328)] w-[calc(var(--u)*270)] object-contain`}
      />
    );
  }

  if (reinforcement.category === "unit") {
    return (
      <>
        <Artwork
          src={reinforcement.art}
          alt=""
          width={340}
          height={340}
          sizes="18rem"
          style={{ filter: `url(#card-tint-${reinforcement.tier})` }}
          className={`${PIECE} top-[calc(var(--u)*42.333)] left-[calc(var(--u)*0.156)] size-[calc(var(--u)*282)]`}
        />
        {/* The mark of the upgrade itself, in the card's corner. */}
        <Artwork
          src={reinforcement.icon}
          alt=""
          width={92}
          height={92}
          className={`${PIECE} top-[calc(var(--u)*42.933)] right-0 size-[calc(var(--u)*76)]`}
        />
      </>
    );
  }

  if (reinforcement.category === "power") {
    return (
      <Artwork
        src={reinforcement.art}
        alt=""
        width={244}
        height={244}
        sizes="13rem"
        className={`${PIECE} top-[calc(var(--u)*80.333)] left-[calc(var(--u)*47.156)] size-[calc(var(--u)*206)]`}
      />
    );
  }

  return (
    // The game lifts an item's drawing when the text under it is long. Here
    // the name pushes it up, as far as the game lifts it.
    <Artwork
      src={reinforcement.art}
      alt=""
      width={276}
      height={276}
      sizes="15rem"
      className={`${PIECE} top-[clamp(calc(var(--u)*52.533),calc(100%_-_var(--u)*228),calc(var(--u)*69.333))] left-[calc(var(--u)*32.156)] size-[calc(var(--u)*228)]`}
    />
  );
}

type ReinforcementCardProps = {
  reinforcement: Reinforcement;
  /** The level of the name, to fit the headings around the card. */
  heading?: "h3" | "h4";
};

export function ReinforcementCard({
  reinforcement,
  heading: Heading = "h3",
}: ReinforcementCardProps) {
  const notes = getNotes(reinforcement);
  const mark =
    "absolute top-1/2 h-[calc(var(--u)*22.044)] w-[calc(var(--u)*8.178)] -translate-y-1/2 bg-[#e9e9e9]";

  return (
    // A unit is a pixel, less where the screen is too narrow for that.
    <article className="group relative isolate flex h-[calc(var(--u)*433.067)] w-[calc(var(--u)*282.311)] shrink-0 flex-col justify-end [--u:min(0.0625rem,calc((100vw_-_2.75rem)/282.311))]">
      {/* The bar, with one lit pip for each level of the card. The card lies over its lower edge. */}
      <Image
        src={`/upgrades/frame/bar-${reinforcement.tier}.png`}
        alt=""
        width={296}
        height={140}
        sizes="16rem"
        className={`${PIECE} top-0 left-0 h-[calc(var(--u)*114.844)] w-[calc(var(--u)*246.756)]`}
      />
      <Image
        src={`/upgrades/frame/back-${BACKS[reinforcement.category]}-${reinforcement.tier}.png`}
        alt=""
        width={324}
        height={484}
        sizes="17rem"
        className={`${PIECE} top-[calc(var(--u)*25.6)] left-[calc(var(--u)*10.136)] h-[calc(var(--u)*407.467)] w-[calc(var(--u)*272.175)]`}
      />

      {/* What is left of the card above the text. */}
      <div className="relative min-h-0 flex-1">
        <Picture reinforcement={reinforcement} />
      </div>

      {/* The price, in the orange the game writes it in on a card. */}
      <p className="absolute top-[calc(var(--u)*33)] flex -translate-y-1/2 items-center font-display leading-none text-[#f7a137]">
        {reinforcement.cost > 0 ? (
          <span className="ml-[calc(var(--u)*57.7)] flex items-center gap-[calc(var(--u)*3.2)] text-[calc(var(--u)*14.4)]">
            <CostIcon className="size-[calc(var(--u)*17.6)]" />
            <span className="sr-only">Cost:</span>
            {reinforcement.cost}
          </span>
        ) : (
          <span className="ml-[calc(var(--u)*58.03)] text-[calc(var(--u)*19.2)]">
            Free
          </span>
        )}
      </p>

      <div className="relative isolate flex shrink-0 flex-col items-center gap-[calc(var(--u)*10)] pb-[calc(var(--u)*12)]">
        {/* The game darkens the card a little behind the text, from above the name down. */}
        <span
          aria-hidden="true"
          className="absolute -top-[calc(var(--u)*100)] right-[calc(var(--u)*19.9)] bottom-[calc(var(--u)*9)] left-[calc(var(--u)*21.6)] -z-10 bg-linear-to-b from-transparent to-black/20 to-70% mask-x-from-88%"
        />

        <Heading className="flex h-[calc(var(--u)*40)] w-full items-center justify-center font-display text-[calc(var(--u)*17)] leading-[calc(var(--u)*20.385)] text-white">
          {/* As wide as the name on one line, for the box inside to measure itself against. */}
          <span className="flex w-max max-w-[calc(var(--u)*220)] justify-center">
            {/* The game keeps a name on one line up to a width, and past it wraps the name in a narrow box. */}
            <span className="relative w-[min(100%,max(calc(var(--u)*102),calc((var(--u)*132_-_100%)*999)))] min-w-min text-center">
              <span
                aria-hidden="true"
                className={`${mark} right-full mr-[calc(var(--u)*5)]`}
              />
              {reinforcement.name}
              <span
                aria-hidden="true"
                className={`${mark} left-full ml-[calc(var(--u)*5)]`}
              />
            </span>
          </span>
        </Heading>

        {/* The game sets this at 17 in a narrower face. At this size the site's face fills the same lines. */}
        <p className="w-[calc(var(--u)*235)] text-[calc(var(--u)*18.15)] leading-[calc(var(--u)*20.385)] text-text">
          {reinforcement.description}
        </p>
        {notes.length > 0 && (
          <p className="w-[calc(var(--u)*235)] text-[calc(var(--u)*17.08)] leading-[calc(var(--u)*19.2)] text-white/60">
            {notes.map((note) => (
              <span key={note} className="block">
                {note}
              </span>
            ))}
          </p>
        )}
      </div>

      {/* The frame the game puts around the card under the pointer. */}
      <Image
        src={`/upgrades/frame/frame-${reinforcement.tier}.png`}
        alt=""
        width={412}
        height={624}
        sizes="19rem"
        className={`${PIECE} pointer-events-none -top-[calc(var(--u)*5.333)] -left-[calc(var(--u)*4.978)] h-[calc(var(--u)*443.733)] w-[calc(var(--u)*292.267)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 motion-reduce:transition-none`}
      />
    </article>
  );
}
