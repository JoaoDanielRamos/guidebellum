import Image from "next/image";
import { signed } from "@/components/openings/hp-change";
import { Artwork } from "@/components/ui/artwork";
import { specialists } from "@/lib/game/openings";

/*
 * The card the game deals a specialist on when a match starts, laid out as
 * the game lays it out: every length here is one the game's own card holds,
 * in the game's units, and `--u` is one of those units. The card is 282.311
 * of them wide and 433.067 high, the size of a reinforcement card.
 *
 * It parts from the game's card in two places. The game's bar says "Initial
 * HP" and the HP a lineup starts with, and a specialist alone has none, so
 * this one says "HP" and what the specialist changes. And the game writes
 * the name over the picture and puts the lineup's two units in the lower
 * frame, where this card has the name and the description and nothing else.
 */

/** A piece that sits at a fixed place on the card. */
const PIECE = "absolute max-w-none";

/** A specialist a strategy recommends. One the game no longer has is left out. */
export function SpecialistCard({ id }: { id: string }) {
  const specialist = specialists.find((one) => one.id === id);

  if (!specialist) return null;

  return (
    // A unit is a pixel, unless what holds the card says otherwise.
    <article className="group relative isolate h-[calc(var(--u)*433.067)] w-[calc(var(--u)*282.311)] shrink-0 [--u:var(--specialist-card-unit,0.0625rem)]">
      {/* The bar of a level 1 card, and the dial the game turns on it. */}
      <Image
        src="/upgrades/frame/bar-1.png"
        alt=""
        width={296}
        height={140}
        unoptimized
        className={`${PIECE} top-0 left-0 h-[calc(var(--u)*114.844)] w-[calc(var(--u)*246.756)]`}
      />
      <Image
        src="/specialists/card/rotation.png"
        alt=""
        width={74}
        height={74}
        unoptimized
        className={`${PIECE} top-[calc(var(--u)*11.017)] left-[calc(var(--u)*13.143)] size-[calc(var(--u)*26.311)]`}
      />
      <Artwork
        src={specialist.image}
        alt=""
        width={324}
        height={338}
        unoptimized
        className={`${PIECE} top-[calc(var(--u)*25.533)] left-[calc(var(--u)*12.156)] h-[calc(var(--u)*282)] w-[calc(var(--u)*272)]`}
      />
      {/* The lower frame hangs under the picture. */}
      <Image
        src="/specialists/card/bottom.png"
        alt=""
        width={324}
        height={150}
        unoptimized
        className={`${PIECE} top-[calc(var(--u)*307.533)] left-[calc(var(--u)*12.156)] h-[calc(var(--u)*125.184)] w-[calc(var(--u)*272)]`}
      />

      <p className="leading-none">
        <span className="absolute top-[calc(var(--u)*33.2)] left-[calc(var(--u)*49.6)] -translate-y-1/2 text-[calc(var(--u)*19)] text-ice uppercase">
          HP
        </span>{" "}
        <span className="absolute top-[calc(var(--u)*33.2)] left-[calc(var(--u)*151.75)] -translate-y-1/2 font-display text-[calc(var(--u)*20)] text-[#f7f4f4]">
          {signed(specialist.hp)}
        </span>
      </p>

      <div className="absolute top-[calc(var(--u)*318)] left-[calc(var(--u)*35.2)] w-[calc(var(--u)*218)]">
        <h3 className="text-center font-display text-[calc(var(--u)*17)] leading-[calc(var(--u)*24)] text-white text-shadow-[0_1px_0.375rem_rgb(0_0_0/0.8)]">
          {specialist.name}
        </h3>
        {/* The game sets this at 17 in a narrower face. At this size the site's face fills the same lines. */}
        <p className="mt-[calc(var(--u)*4)] text-[calc(var(--u)*18.15)] leading-[calc(var(--u)*21.5)] text-[#e6e9f2]">
          {specialist.description}
        </p>
      </div>

      {/* The frame the game puts around the card under the pointer. */}
      <Image
        src="/specialists/card/frame-lit.png"
        alt=""
        width={412}
        height={624}
        unoptimized
        className={`${PIECE} pointer-events-none -top-[calc(var(--u)*5.333)] -left-[calc(var(--u)*4.978)] h-[calc(var(--u)*443.733)] w-[calc(var(--u)*292.267)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 motion-reduce:transition-none`}
      />
    </article>
  );
}

/**
 * The specialists a strategy recommends, three to a row. The cards shrink
 * with the column to stay three abreast, never past a pixel to the game's
 * unit, and where the words would get too small to read they wrap instead.
 */
export function SpecialistCards({ ids }: { ids: string[] }) {
  return (
    <div className="@container">
      <ul className="flex flex-wrap gap-4 [--specialist-card-unit:clamp(0.045rem,calc((100cqw_-_2rem_-_1px)/3/282.311),0.0625rem)]">
        {ids.map((id) => (
          <li key={id}>
            <SpecialistCard id={id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
