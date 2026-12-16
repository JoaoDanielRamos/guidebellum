import type { ReactNode } from "react";
import { SIDE_HEADING } from "@/components/board/board-look";
import { PickSquare } from "@/components/strategies/pick-square";
import { Artwork } from "@/components/ui/artwork";
import { CostIcon } from "@/components/ui/icons";
import { LABEL } from "@/components/ui/labels";
import { buildings, catalog } from "@/lib/board/boards";
import type { Built } from "@/lib/board/layout";
import { artOf } from "@/lib/game/icon-art";
import { items } from "@/lib/game/items";
import { reinforcements } from "@/lib/game/reinforcements";
import { towerUpgrades } from "@/lib/game/tower-upgrades";
import type { StrategyParts, UnitLine } from "@/lib/strategies/parts";

/** The levels above the first, the highest first, as in "L3, L2 ×2". */
function levelsOf(levels: number[]): string {
  const counts = new Map<number, number>();
  for (const level of levels) {
    if (level > 1) counts.set(level, (counts.get(level) ?? 0) + 1);
  }

  return [...counts]
    .map(([level, count]) => `L${level}${count > 1 ? ` ×${count}` : ""}`)
    .join(", ");
}

/** What the units of a side cost together. */
function Total({ units }: { units: UnitLine[] }) {
  return (
    <p className="flex items-center gap-1 font-display text-sm text-credit-soft">
      <CostIcon className="size-4" />
      <span className="sr-only">Cost:</span>
      {units.reduce((sum, { supply }) => sum + supply, 0)}
    </p>
  );
}

/** A line of small squares with what they are before them. Nothing for an empty one. */
function Line({ name, children }: { name: string; children: ReactNode[] }) {
  if (children.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <span className="w-11 shrink-0 text-sm text-text-dim">{name}</span>
      <span className="flex flex-wrap gap-1">{children}</span>
    </div>
  );
}

/** The tech of a unit, each one named as it is pointed at. */
function techOf({ unit: slug, techs }: UnitLine, named: boolean) {
  const unit = catalog.units.get(slug);

  return techs.flatMap((id) => {
    const tech = unit?.techs.find((one) => one.id === id);

    return unit && tech ? (
      <PickSquare
        key={`${slug} ${id}`}
        small
        icon={tech.icon}
        art="tech"
        label={named ? `${unit.name}: ${tech.name}` : tech.name}
      />
    ) : (
      []
    );
  });
}

/** The buildings a side has standing. */
function builtOf({ ids }: Built) {
  return ids.flatMap((id) => {
    const building = buildings.find((one) => one.id === id);

    return building ? (
      <PickSquare
        key={id}
        small
        icon={building.icon}
        art="picture"
        label={building.name}
      />
    ) : (
      []
    );
  });
}

/** One of the player's units: its squads counted, their levels, what they cost, and its tech. */
function UnitRow({ line }: { line: UnitLine }) {
  const unit = catalog.units.get(line.unit);
  if (!unit) return null;

  const levels = levelsOf(line.levels);

  return (
    <li className="flex gap-3 py-2.5">
      <span className="relative h-fit shrink-0">
        <Artwork
          src={unit.thumbnail}
          alt=""
          width={174}
          height={174}
          unoptimized
          boxed
          className="size-11 border border-edge object-cover"
        />
        <span className="absolute right-0 bottom-0 bg-void/85 px-1 font-display text-[0.6rem] text-white">
          ×{line.count}
        </span>
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex items-baseline justify-between gap-2 text-lg leading-tight">
          <span className="text-white">{unit.name}</span>
          <span className="flex shrink-0 items-center gap-1 text-sm text-text-dim">
            {levels && `${levels} · `}
            <CostIcon className="size-3.5" />
            <span className="sr-only">Cost:</span>
            {line.supply}
          </span>
        </p>
        <Line name="Tech">{techOf(line, false)}</Line>
      </div>
    </li>
  );
}

/** One of the enemy's units: its picture, with its squads counted and its highest level. */
function EnemyChip({ line }: { line: UnitLine }) {
  const unit = catalog.units.get(line.unit);
  if (!unit) return null;

  const [highest = 1] = line.levels;
  const name = `${unit.name}${line.count > 1 ? ` ×${line.count}` : ""}${
    highest > 1 ? `, level ${highest}` : ""
  }`;

  return (
    <li className="relative" title={name}>
      <Artwork
        src={unit.thumbnail}
        alt={name}
        width={174}
        height={174}
        unoptimized
        boxed
        className="size-11 border border-red-400/80 object-cover"
      />
      {line.count > 1 && (
        <span
          aria-hidden="true"
          className="absolute right-0 bottom-0 bg-void/85 px-1 font-display text-[0.6rem] text-white"
        >
          ×{line.count}
        </span>
      )}
      {highest > 1 && (
        <span
          aria-hidden="true"
          className="absolute top-0 left-0 bg-void/85 px-1 font-display text-[0.6rem] text-credit-soft"
        >
          L{highest}
        </span>
      )}
    </li>
  );
}

/**
 * What the enemy took beyond its squads and their tech: reinforcements, items
 * and army purchases, in one line.
 */
function takenBy(enemy: NonNullable<StrategyParts["enemy"]>) {
  const forUnits = enemy.reinforcements.flatMap((id) => {
    const reinforcement = reinforcements.find((one) => one.id === id);
    if (!reinforcement) return [];

    const unit = reinforcement.unit && catalog.units.get(reinforcement.unit);
    return (
      <PickSquare
        key={`card ${id}`}
        small
        icon={reinforcement.icon}
        art={artOf(reinforcement)}
        label={
          unit ? `${unit.name}: ${reinforcement.name}` : reinforcement.name
        }
      />
    );
  });
  const carried = enemy.items.flatMap((id) => {
    const item = items.find((one) => one.id === id);

    return item ? (
      <PickSquare
        key={`item ${id}`}
        small
        icon={item.icon}
        art="item"
        label={item.name}
      />
    ) : (
      []
    );
  });
  const army = Object.entries(enemy.army).flatMap(([id, times]) => {
    const purchase =
      reinforcements.find((one) => one.id === id) ??
      towerUpgrades.find((one) => one.id === id);
    if (!purchase) return [];

    return (
      <PickSquare
        key={`army ${id}`}
        small
        icon={purchase.icon}
        art={artOf(purchase)}
        label={`${purchase.name}${times > 1 ? ` ×${times}` : ""}`}
      />
    );
  });

  return [...forUnits, ...carried, ...army];
}

/**
 * Both armies beside a strategy's description. Yours: each unit with its squads
 * counted, their levels, what they cost and its tech, then what is built.
 * The enemy's is shorter: its units, their tech, and everything else it took
 * in one line. It is left out where the author set nothing on that side.
 */
export function StrategyArmies({ parts }: { parts: StrategyParts }) {
  const { yours, enemy } = parts;

  return (
    <div className="space-y-4">
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className={`${LABEL} text-sky`}>Yours</h2>
          <Total units={yours.units} />
        </div>
        <ul className="mt-1 divide-y divide-edge/40">
          {yours.units.map((line) => (
            <UnitRow key={line.unit} line={line} />
          ))}
        </ul>
        <div className="mt-1 space-y-1.5 border-t border-edge/40 pt-2.5 empty:hidden">
          <Line name="Built">{builtOf(yours.built)}</Line>
        </div>
      </section>

      {enemy && (
        <section className="border-t border-edge/60 pt-4">
          <div className="flex items-baseline justify-between">
            <h2 className={`${LABEL} ${SIDE_HEADING.enemy.tone}`}>
              {SIDE_HEADING.enemy.label}
            </h2>
            <Total units={enemy.units} />
          </div>
          <ul className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
            {enemy.units.map((line) => (
              <EnemyChip key={line.unit} line={line} />
            ))}
          </ul>
          <div className="mt-2.5 space-y-1.5 empty:hidden">
            <Line name="Tech">
              {enemy.units.flatMap((line) => techOf(line, true))}
            </Line>
            <Line name="Cards">{takenBy(enemy)}</Line>
            <Line name="Built">{builtOf(enemy.built)}</Line>
          </div>
        </section>
      )}
    </div>
  );
}
