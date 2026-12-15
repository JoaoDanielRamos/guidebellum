import type { ReactNode } from "react";
import { Artwork } from "@/components/ui/artwork";
import { Frame } from "@/components/ui/frame";
import { CostIcon } from "@/components/ui/icons";
import { LABEL } from "@/components/ui/labels";
import { Tooltip } from "@/components/ui/tooltip";
import { catalog } from "@/lib/board/boards";
import { CENTER_NAMES } from "@/lib/game/centers";
import { artOf } from "@/lib/game/icon-art";
import { items } from "@/lib/game/items";
import { reinforcements } from "@/lib/game/reinforcements";
import { towerUpgrades } from "@/lib/game/tower-upgrades";
import type { StrategyParts } from "@/lib/strategies/parts";

/** How a small picture sits in its square: the ground under it, and how it fills it. */
const ART = {
  /** A tech icon on the game's steel square. */
  tech: { tile: "bg-steel p-0.5", image: "size-full object-contain" },
  /** An item, drawn with a ground of its own. */
  item: { tile: "bg-row p-0.5", image: "size-full object-contain" },
  /** A drawing on a clear background. */
  glyph: {
    tile: "bg-linear-to-b from-signal to-signal-deep p-1",
    image: "size-full object-contain",
  },
  /** A picture that fills its square. */
  picture: { tile: "bg-row-dim", image: "size-full object-cover" },
  /** A Battlefield Power's drawing, on the light the game puts behind it. */
  power: {
    tile: "grid place-items-center bg-[radial-gradient(circle,#2f5b9a,#0e1a33_75%)]",
    image: "size-4/5 object-contain",
  },
};

export type PickArt = keyof typeof ART;

type PickSquareProps = {
  icon: string;
  art: PickArt;
  /** Its name, for whoever cannot see the picture. Left out where the name stands beside it. */
  label?: string;
  /** Set where many stand in a line, each named only as it is pointed at. */
  small?: boolean;
  /** The colour of its border, where it is not the usual one. */
  className?: string;
};

/** Something a strategy takes, as a small square: a tech, an item, a card, a building. */
export function PickSquare({
  icon,
  art,
  label,
  small = false,
  className = small ? "border-edge/70" : "border-edge",
}: PickSquareProps) {
  const { tile, image } = ART[art];

  return (
    <span
      title={label}
      className={`block shrink-0 border ${tile} ${
        small ? "size-7 p-0.5" : "size-11"
      } ${className}`}
    >
      <Artwork
        src={icon}
        alt={label ?? ""}
        width={128}
        height={128}
        unoptimized
        boxed
        className={image}
      />
    </span>
  );
}

/** The kinds of card, as the tag under a card's name says them. */
const KINDS = {
  power: { name: "Battlefield Power", tone: "text-sky" },
  support: { name: "Support", tone: "text-sky" },
  army: { name: "Army Upgrade", tone: "text-credit-soft" },
  research: { name: CENTER_NAMES.research, tone: "text-credit-soft" },
  command: { name: CENTER_NAMES.command, tone: "text-credit-soft" },
  unit: { name: "Unit Card", tone: "text-ice" },
  equipment: { name: "Equipment", tone: "text-ice" },
};

type Taken = {
  id: string;
  name: string;
  description: string;
  icon: string;
  art: PickArt;
  kind: keyof typeof KINDS;
  /** In supply. Left out for what has no price. */
  cost?: number;
  /** How many times it is taken, when more than once. */
  times?: number;
};

/**
 * A reinforcement, by its id, as one of a kind. Nothing for an id the game no
 * longer has.
 */
function reinforcement(id: string, kind: Taken["kind"], times = 1): Taken[] {
  const found = reinforcements.find((one) => one.id === id);
  if (!found) return [];

  const { name, description, icon, cost } = found;

  return [
    {
      id,
      name,
      description,
      icon,
      cost,
      art: kind === "power" ? "power" : artOf(found),
      kind,
      times: times > 1 ? times : undefined,
    },
  ];
}

function towerUpgrade(id: string): Taken[] {
  const found = towerUpgrades.find((one) => one.id === id);
  if (!found) return [];

  const { name, description, icon, cost, center: kind } = found;
  return [{ id, name, description, icon, cost, art: artOf(found), kind }];
}

function item(id: string): Taken[] {
  const found = items.find((one) => one.id === id);
  if (!found) return [];

  const { name, description, icon } = found;
  return [{ id, name, description, icon, art: "item", kind: "equipment" }];
}

/** One card: its picture, its name with its price beside it, and its kind under the name. */
function Tile({ taken }: { taken: Taken }) {
  const { name, description, icon, art, cost, times } = taken;
  const kind = KINDS[taken.kind];

  return (
    <li>
      <Tooltip title={name} content={description}>
        <div className="flex items-center gap-3">
          <span className="relative shrink-0">
            <PickSquare icon={icon} art={art} />
            {times && (
              <span className="absolute -top-1.5 -right-1.5 grid h-4 min-w-4 place-items-center bg-edge-bright px-0.5 font-display text-[0.6rem] text-void">
                ×{times}
              </span>
            )}
          </span>
          <span className="leading-tight">
            <span className="flex items-baseline gap-2.5">
              <span className="text-lg text-white">{name}</span>
              {cost !== undefined && (
                <span className="inline-flex items-center gap-1 text-base text-credit-soft">
                  {cost === 0 ? (
                    "Free"
                  ) : (
                    <>
                      <CostIcon className="size-3.5" />
                      <span className="sr-only">Cost:</span>
                      {cost}
                    </>
                  )}
                </span>
              )}
            </span>
            <span
              className={`mt-1 block font-display text-[0.6rem] tracking-wider uppercase ${kind.tone}`}
            >
              {kind.name}
            </span>
          </span>
        </div>
      </Tooltip>
    </li>
  );
}

/** A row of the panel: what the cards are for in a column on the left, then the cards. */
function Row({ head, taken }: { head: ReactNode; taken: Taken[] }) {
  if (taken.length === 0) return null;

  return (
    <div className="grid items-center gap-x-6 gap-y-3 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
      {head}
      <ul className="flex flex-wrap gap-x-9 gap-y-4">
        {taken.map((one) => (
          <Tile key={`${one.kind} ${one.id}`} taken={one} />
        ))}
      </ul>
    </div>
  );
}

type RecommendedCardsProps = { recommended: StrategyParts["recommended"] };

/**
 * The cards a strategy means to take, in one panel: a row for each unit that
 * gets something, then one each for the army's upgrades, the powers and the
 * support cards. They have no order, since the game deals its cards at
 * random. Nothing at all for a strategy that names none.
 */
export function RecommendedCards({ recommended }: RecommendedCardsProps) {
  const units = recommended.units.flatMap(
    ({ unit: slug, reinforcements: own, items: carried }) => {
      const unit = catalog.units.get(slug);
      const taken = [
        ...own.flatMap((id) => reinforcement(id, "unit")),
        ...carried.flatMap(item),
      ];

      return unit && taken.length > 0 ? { unit, taken } : [];
    },
  );
  const army = [
    ...Object.entries(recommended.army).flatMap(([id, times]) =>
      reinforcement(id, "army", times),
    ),
    ...recommended.research.flatMap(towerUpgrade),
    ...recommended.command.flatMap(towerUpgrade),
  ];
  const powers = recommended.powers.flatMap((id) => reinforcement(id, "power"));
  const support = recommended.support.flatMap((id) =>
    reinforcement(id, "support"),
  );

  if (units.length + army.length + powers.length + support.length === 0) {
    return null;
  }

  const named = (name: string) => (
    <h3 className="text-base text-text-dim">{name}</h3>
  );

  return (
    <section>
      <h2 className={`${LABEL} text-sky`}>Recommended Cards</h2>
      <p className="mt-1 text-base text-text-dim">
        Point at a card for what it does.
      </p>
      <Frame className="mt-4 divide-y divide-edge/50 px-5 py-1">
        {units.map(({ unit, taken }) => (
          <Row
            key={unit.slug}
            head={
              <h3 className="flex items-center gap-2.5">
                <Artwork
                  src={unit.thumbnail}
                  alt=""
                  width={174}
                  height={174}
                  unoptimized
                  boxed
                  className="size-11 border border-edge object-cover"
                />
                <span className="text-lg text-white">{unit.name}</span>
              </h3>
            }
            taken={taken}
          />
        ))}
        <Row head={named("Army Upgrades")} taken={army} />
        <Row head={named("Battlefield Powers")} taken={powers} />
        <Row head={named("Support")} taken={support} />
      </Frame>
    </section>
  );
}
