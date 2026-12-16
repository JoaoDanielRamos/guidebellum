import { memo, type PointerEvent } from "react";
import { HpChange } from "@/components/openings/hp-change";
import { SpecialistPlate } from "@/components/openings/specialist-plate";
import { SquadPicture } from "@/components/openings/squad-picture";
import { frameStyles } from "@/components/ui/frame";
import type {
  OpeningLineup,
  OpeningPick,
  OpeningSpecialist,
} from "@/lib/game/openings";
import { shortSpecialistName } from "@/lib/game/specialist-name";

type TileProps = {
  picked: boolean;
  onPick: (pick: Partial<OpeningPick>) => void;
  /**
   * Called with the pick when the pointer or the focus comes onto the tile, and
   * with null when the focus leaves it. The list says when the pointer has left.
   */
  onPreview: (pick: Partial<OpeningPick> | null) => void;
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

/** The mark on the tile that is the pick. */
function Picked({ className = "" }: { className?: string }) {
  return (
    <>
      <span className="sr-only">, </span>
      <span
        className={`bg-signal px-1.5 py-0.5 font-display text-xs text-white ${className}`}
      >
        Picked
      </span>
    </>
  );
}

type SpecialistTileProps = TileProps & { specialist: OpeningSpecialist };

/** A specialist to pick: a small copy of its card, with what it adds to the starting HP or takes from it. */
export const SpecialistTile = memo(function SpecialistTile({
  specialist,
  picked,
  onPick,
  onPreview,
}: SpecialistTileProps) {
  const show = () => onPreview({ specialist: specialist.id });
  const hide = () => onPreview(null);

  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={() => onPick({ specialist: specialist.id })}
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
            {shortSpecialistName(specialist.name)}
            <span className="sr-only"> Specialist, </span>
          </>
        }
        sizes="(min-width: 40rem) 10rem, 50vw"
      >
        <HpChange as="span" value={specialist.hp} className="text-base" />
        {/*
          A tab on the lower edge of the card, half of it hanging under: the
          foot is too narrow to take it beside the HP, and a line of its own
          would make this card taller than the others.
        */}
        {picked && (
          <Picked className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2" />
        )}
      </SpecialistPlate>
    </button>
  );
});

type LineupTileProps = TileProps & { lineup: OpeningLineup };

/** A starting lineup to pick: its squads, with what it adds to the starting HP or takes from it. */
export const LineupTile = memo(function LineupTile({
  lineup,
  picked,
  onPick,
  onPreview,
}: LineupTileProps) {
  const show = () => onPreview({ lineup: lineup.id });
  const hide = () => onPreview(null);
  const pick = () => onPick({ lineup: lineup.id });

  return (
    // Raised over the tiles beside it while a tooltip of its own is showing.
    // What is on the tile is one column as wide as the pictures, in the middle of it.
    <div
      onPointerEnter={entering(show)}
      className={`${frameStyles({ tone: picked ? "picked" : "panel" })} grid h-full content-start justify-center gap-2.5 px-2.5 pt-3 pb-3.5 before:transition-colors hover:z-10 hover:before:bg-edge-bright has-[[data-lingering]]:z-10`}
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
        className="relative z-10 flex cursor-pointer gap-2 max-lg:**:[[role=tooltip]]:hidden"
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
        className="flex items-center justify-between gap-2 text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-sky"
      >
        {/* The pictures say which lineup it is. This says it in words. */}
        <span className="sr-only">{lineup.name}, </span>
        <HpChange as="span" value={lineup.hp} className="text-base" />
        {picked && <Picked />}
      </button>
    </div>
  );
});
