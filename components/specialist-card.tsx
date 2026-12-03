import Image from "next/image";
import { HpChange } from "@/components/hp-change";
import type { Specialist } from "@/lib/openings";

type SpecialistCardProps = {
  specialist: Specialist;
  /** Load the artwork immediately. Set it for cards visible without scrolling. */
  eager?: boolean;
};

export function SpecialistCard({
  specialist,
  eager = false,
}: SpecialistCardProps) {
  return (
    <article className="flex h-full flex-col">
      {/* The artwork is drawn as a card already, frame included. */}
      <Image
        src={specialist.image}
        alt=""
        width={324}
        height={338}
        sizes="(min-width: 80rem) 12.5rem, (min-width: 64rem) 20vw, (min-width: 48rem) 25vw, (min-width: 40rem) 33vw, 50vw"
        quality={90}
        loading={eager ? "eager" : "lazy"}
        className="h-auto w-full"
      />
      <div className="flex flex-1 flex-col gap-1.5 border-x border-b border-edge/60 bg-void px-2.5 pt-2 pb-3">
        <h2 className="font-display text-sm text-ice">{specialist.name}</h2>
        <HpChange value={specialist.hp} />
        <p className="text-base text-text">{specialist.description}</p>
      </div>
    </article>
  );
}
