import { memo, type PointerEvent } from "react";
import { frameStyles } from "@/components/frame";
import { HpChange, hpTone, signed } from "@/components/hp-change";
import { RunningNumber } from "@/components/running-number";
import { SpecialistPlate } from "@/components/specialist-plate";
import { SquadPicture } from "@/components/squad-picture";
import type { OpeningLineup, OpeningSpecialist } from "@/lib/openings";

type TileProps = {
  /** The HP a match would start on with this pick beside the other one made. */
  total: number;
  /** How far that is from the HP of the opening as it is picked. */
  change: number;
  picked: boolean;
  /** Whose opening it is, as in "you". */
  who: string;
  onPick: (id: string) => void;
  /**
   * Called with the id when the pointer or the focus comes onto the tile, and
   * with null when the focus leaves it. The list says when the pointer has left.
   */
  onPreview: (id: string | null) => void;
};

/**
 * The pointer coming onto a tile shows what the tile would do. A finger does
 * not: it is on its way to a tap, or to scrolling the page.
 */
function entering(show: () => void) {
  return (event: PointerEvent) => {
    if (event.pointerType !== "touch") show();
  };
}

/*
 * A tile is named by what is written on it, so that it can be asked for by
 * the words it shows. The words that join those up are for a screen reader
 * only: the eye has the caption above the tiles.
 */

/** The HP a tile would start a match on. */
function Total({ who, total }: Pick<TileProps, "who" | "total">) {
  return (
    <>
      <span className="sr-only">, starts {who} on </span>
      <RunningNumber
        value={total}
        className="text-2xl leading-none font-semibold text-white"
      />
      <span className="sr-only"> HP, </span>
    </>
  );
}

/** How a tile stands to the pick: it is the pick, or it would move the HP by so much. */
function Standing({ picked, change }: Pick<TileProps, "picked" | "change">) {
  return picked ? (
    <span className="self-center bg-signal px-1.5 py-0.5 font-display text-xs text-white">
      Picked
    </span>
  ) : (
    <span className={`text-base ${hpTone(change)}`}>
      <RunningNumber value={change === 0 ? "Same" : signed(change)} />
      <span className="sr-only">
        {change === 0 ? " as the pick" : " from the pick"}
      </span>
    </span>
  );
}

type SpecialistTileProps = TileProps & { specialist: OpeningSpecialist };

/** A specialist to pick: a small copy of its card, with the HP it would start a match on. */
export const SpecialistTile = memo(function SpecialistTile({
  specialist,
  total,
  change,
  picked,
  who,
  onPick,
  onPreview,
}: SpecialistTileProps) {
  const show = () => onPreview(specialist.id);
  const hide = () => onPreview(null);

  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={() => onPick(specialist.id)}
      onPointerEnter={entering(show)}
      onFocus={show}
      onBlur={hide}
      className="block w-full text-left transition-[filter] duration-150 not-aria-pressed:hover:brightness-112 not-aria-pressed:hover:drop-shadow-[0_0_0.375rem_rgb(136_176_236/0.5)] aria-pressed:drop-shadow-[0_0_0.625rem_rgb(56_105_177/0.95)] motion-reduce:transition-none"
    >
      <SpecialistPlate
        specialist={specialist}
        // Every one of them is a specialist, and the tile is narrow.
        name={
          <>
            {specialist.name.replace(/ Specialist$/, "")}
            <span className="sr-only"> Specialist, </span>
          </>
        }
        sizes="(min-width: 40rem) 10rem, 50vw"
      >
        <HpChange as="span" value={specialist.hp} className="text-base" />
        <span className="flex items-baseline justify-between gap-1.5">
          <Total who={who} total={total} />
          <Standing picked={picked} change={change} />
        </span>
      </SpecialistPlate>
    </button>
  );
});

type LineupTileProps = TileProps & { lineup: OpeningLineup };

/** A starting lineup to pick: its squads, with the HP it would start a match on. */
export const LineupTile = memo(function LineupTile({
  lineup,
  total,
  change,
  picked,
  who,
  onPick,
  onPreview,
}: LineupTileProps) {
  const show = () => onPreview(lineup.id);
  const hide = () => onPreview(null);
  const pick = () => onPick(lineup.id);

  return (
    // Raised over the tiles beside it while a tooltip of its own is showing.
    <div
      onPointerEnter={entering(show)}
      className={`${frameStyles({ tone: picked ? "picked" : "panel" })} flex h-full flex-col gap-2.5 px-3 pt-3 pb-3.5 before:transition-colors hover:z-10 hover:before:bg-edge-bright has-[[data-lingering]]:z-10`}
    >
      {/*
        The pictures lie over the button, so that each one can show its
        tooltip. A click on them picks the lineup as a click beside them
        does. On a small screen a tooltip is a sheet across the bottom of
        it, which a tap meant for the tile would bring up, so there the
        tiles go without: the lineup that is picked has them above.
      */}
      <div
        onClick={pick}
        className="relative z-10 flex cursor-pointer gap-2 self-start max-lg:**:[[role=tooltip]]:hidden"
      >
        {lineup.squads.map((squad) => (
          <SquadPicture key={squad.unit.slug} {...squad} />
        ))}
      </div>
      {/* The button reaches over the whole tile, and its focus ring goes around it. */}
      <button
        type="button"
        aria-pressed={picked}
        onClick={pick}
        onFocus={show}
        onBlur={hide}
        className="flex items-baseline justify-between gap-2 text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-sky"
      >
        {/* The pictures say which lineup it is. This says it in words. */}
        <span className="sr-only">{lineup.name}, </span>
        <HpChange as="span" value={lineup.hp} className="text-base" />
        <span className="flex items-baseline gap-2">
          <Total who={who} total={total} />
          <Standing picked={picked} change={change} />
        </span>
      </button>
    </div>
  );
});
