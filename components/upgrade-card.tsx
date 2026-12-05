import { Artwork } from "@/components/artwork";
import { Frame } from "@/components/frame";
import { CostIcon } from "@/components/icons";
import type { Upgrade } from "@/lib/upgrades";

/** The rounds the card is limited to, for the ones that are. */
function getNote({ rounds }: Upgrade): string | undefined {
  if (rounds?.from) return `Offered from round ${rounds.from}`;
  if (rounds?.until) return `Offered until round ${rounds.until}`;
}

type UpgradeCardProps = {
  upgrade: Upgrade;
  /** The level of the name, to fit the headings around the card. */
  heading?: "h3" | "h4";
};

export function UpgradeCard({
  upgrade,
  heading: Heading = "h3",
}: UpgradeCardProps) {
  const note = getNote(upgrade);

  return (
    <Frame className="flex h-full gap-3 p-2.5 pb-3">
      <span
        className={`size-18 shrink-0 ${
          upgrade.glyph
            ? "bg-linear-to-b from-signal to-signal-deep p-2.5"
            : "bg-row-dim"
        }`}
      >
        <Artwork
          src={upgrade.icon}
          alt=""
          width={128}
          height={128}
          className={`size-full ${
            upgrade.glyph ? "object-contain" : "object-cover"
          }`}
        />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <Heading className="font-display text-sm text-ice">
            {upgrade.name}
          </Heading>
          <p className="flex shrink-0 items-center gap-1 text-credit-soft">
            {upgrade.cost > 0 ? (
              <>
                <CostIcon className="size-4" />
                <span className="sr-only">Cost:</span>
                {upgrade.cost}
              </>
            ) : (
              "Free"
            )}
          </p>
        </div>
        <p className="mt-1 text-base text-text">{upgrade.description}</p>
        {note && <p className="mt-1.5 text-base text-text-dim">{note}</p>}
      </div>
    </Frame>
  );
}
