import type { ReactNode } from "react";
import { Artwork } from "@/components/ui/artwork";
import type { OpeningSpecialist } from "@/lib/game/openings";

type SpecialistPlateProps = {
  specialist: OpeningSpecialist;
  /** The name written on the art. The specialist's own, unless a shorter one is given. */
  name?: ReactNode;
  sizes: string;
  /** What stands under the art, between the lines of its frame. */
  children: ReactNode;
};

/**
 * A small copy of a specialist's card. The game's art is only the top of the
 * card, so here it fades out toward its lower edge, the name is written on it
 * there, and a foot carries the lines of its frame further down. Every piece
 * is a span, for the plate to fit inside a button.
 */
export function SpecialistPlate({
  specialist,
  name = specialist.name,
  sizes,
  children,
}: SpecialistPlateProps) {
  return (
    <span className="flex flex-col">
      <span className="relative block">
        <Artwork
          src={specialist.image}
          alt=""
          width={324}
          height={338}
          sizes={sizes}
          quality={90}
          className="h-auto w-full"
        />
        {/* The art's frame stops short of its right edge, where its ticks are. The fade keeps inside the frame. */}
        <span
          aria-hidden="true"
          className="absolute right-[5.2%] bottom-0 left-[1%] h-1/2 bg-linear-to-b from-panel/0 via-panel/90 via-62% to-panel"
        />
        <span className="absolute right-[7.4%] bottom-1 left-[3%] text-center font-display text-xs leading-tight text-white text-shadow-[0_1px_0.375rem_rgb(0_0_0/0.8)]">
          {name}
        </span>
      </span>
      {/* As wide as the art's frame, with lines in the colour of the frame's own. */}
      <span className="relative flex w-[95.7%] flex-col gap-0.5 bg-panel px-2.5 pt-1.5 pb-2.5 shadow-[inset_1px_0_0_#5a6390,inset_-1px_0_0_#5a6390,inset_0_-1px_0_#5a6390]">
        {children}
      </span>
    </span>
  );
}
