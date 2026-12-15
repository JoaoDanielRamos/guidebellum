"use client";

import Link from "next/link";
import { useState } from "react";
import { LabItems } from "@/components/lab/lab-items";
import { LabOption } from "@/components/lab/lab-option";
import { LabResult } from "@/components/lab/lab-result";
import { Frame, frameStyles } from "@/components/ui/frame";
import { CostIcon, GameIcon } from "@/components/ui/icons";
import { LevelStepper } from "@/components/ui/level-stepper";
import { RunningNumber } from "@/components/ui/running-number";
import { SectionTab } from "@/components/ui/section-tab";
import { artOf } from "@/lib/game/icon-art";
import type { Item } from "@/lib/game/items";
import {
  applyLoadout,
  getItemSlots,
  getTechPrice,
  TECH_PRICE_STEP,
  type Loadout,
} from "@/lib/game/loadout";
import type { Specialist } from "@/lib/game/openings";
import type { Reinforcement } from "@/lib/game/reinforcements";
import type { TowerUpgrade } from "@/lib/game/tower-upgrades";
import type { Level, Tech, Unit } from "@/lib/game/units";
import { track } from "@/lib/site/analytics";

/** The two centers. How long a purchase lasts is in the game's own words. */
const CENTERS = [
  {
    id: "research",
    label: "Research Center",
    lasts: "Permanent once purchased. A second level adds to the first.",
  },
  { id: "command", label: "Command Center", lasts: "Valid for 1 round." },
] as const;

/**
 * What is picked, by id. The lab outlives the lists it is handed: the site
 * keeps it while its visitor is on another page, and hands it new objects on
 * the way back. A pick kept as an object would stop matching its own entry.
 */
type Picks = {
  /** Counted from 1. */
  level: number;
  /** In the order they were bought. */
  techs: string[];
  items: string[];
  /** A reinforcement taken twice is in the list twice. */
  reinforcements: string[];
  towerUpgrades: string[];
  specialist?: string;
};

const NO_PICKS: Picks = {
  level: 1,
  techs: [],
  items: [],
  reinforcements: [],
  towerUpgrades: [],
};

/** The list with the id taken out if it is in it, and added if it is not. */
function toggled(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
}

/** The entries with these ids, in the order of the ids. */
function withIds<Entry extends { id: string }>(
  list: Entry[],
  ids: string[],
): Entry[] {
  return ids.flatMap((id) => list.find((entry) => entry.id === id) ?? []);
}

type UnitLabProps = {
  unit: Unit;
  /** In ascending order, starting from level 1. */
  levels: Level[];
  /** The items the unit can mount. */
  items: Item[];
  /**
   * The reinforcements that change the unit: its own first, then the army
   * upgrades.
   */
  reinforcements: Reinforcement[];
  /** The tower upgrades that reach the unit. */
  towerUpgrades: TowerUpgrade[];
  /** The specialists that change the unit. */
  specialists: Specialist[];
};

/**
 * A unit to try levels, tech, reinforcements, items, a specialist and tower
 * upgrades on.
 */
export function UnitLab({
  unit,
  levels,
  items,
  reinforcements,
  towerUpgrades,
  specialists,
}: UnitLabProps) {
  const [picks, setPicks] = useState(NO_PICKS);
  const loadout: Loadout = {
    level: picks.level,
    techs: withIds(unit.techs, picks.techs),
    items: withIds(items, picks.items),
    reinforcements: withIds(reinforcements, picks.reinforcements),
    towerUpgrades: withIds(towerUpgrades, picks.towerUpgrades),
    specialist: specialists.find(({ id }) => id === picks.specialist),
  };
  const build = applyLoadout(unit, loadout, levels);
  const itemSlots = getItemSlots(unit, loadout.reinforcements);
  const techsFull = loadout.techs.length >= unit.techSlots;

  function update(change: (current: Picks) => Partial<Picks>) {
    setPicks((current) => ({ ...current, ...change(current) }));
  }

  /** How many items the unit can carry with these reinforcements on it. */
  function slotsWith(reinforcementIds: string[]) {
    return getItemSlots(unit, withIds(reinforcements, reinforcementIds));
  }

  /** For the count of what people try in the lab: what changed, on which unit. */
  function note(
    category:
      "tech" | "reinforcement" | "item" | "specialist" | "tower_upgrade",
    option: string,
    on: boolean,
  ) {
    track("lab_loadout_updated", {
      unit_slug: unit.slug,
      category,
      option,
      on,
    });
  }

  function toggleTech(tech: Tech) {
    note("tech", tech.name, !picks.techs.includes(tech.id));
    update(({ techs }) => ({ techs: toggled(techs, tech.id) }));
  }

  /**
   * Puts a reinforcement on the unit that many times. Most can be taken once.
   */
  function setCopies(reinforcement: Reinforcement, copies: number) {
    note("reinforcement", reinforcement.name, copies > 0);
    update((current) => {
      const taken = [
        ...current.reinforcements.filter((id) => id !== reinforcement.id),
        ...Array<string>(copies).fill(reinforcement.id),
      ];

      // An item slot that goes takes the item in it along.
      return {
        reinforcements: taken,
        items: current.items.slice(0, slotsWith(taken)),
      };
    });
  }

  function toggleTowerUpgrade(upgrade: TowerUpgrade) {
    note(
      "tower_upgrade",
      upgrade.name,
      !picks.towerUpgrades.includes(upgrade.id),
    );
    update((current) => ({
      towerUpgrades: current.towerUpgrades.includes(upgrade.id)
        ? // A second level goes when its first one does.
          withIds(towerUpgrades, current.towerUpgrades)
            .filter(
              ({ id, after }) => id !== upgrade.id && after !== upgrade.id,
            )
            .map(({ id }) => id)
        : [...current.towerUpgrades, upgrade.id],
    }));
  }

  function toggleItem(item: Item) {
    note("item", item.name, !picks.items.includes(item.id));
    update((current) => {
      if (current.items.includes(item.id)) {
        return { items: toggled(current.items, item.id) };
      }

      // With every slot taken, the item replaces the last one mounted.
      const kept = current.items.slice(
        0,
        slotsWith(current.reinforcements) - 1,
      );
      return { items: [...kept, item.id] };
    });
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="flex flex-col gap-10">
        <section aria-label="Level">
          <SectionTab>Level</SectionTab>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <LevelStepper
              level={loadout.level}
              highest={levels.length}
              onChange={(level) => {
                update(() => ({ level }));
                track("lab_loadout_updated", {
                  unit_slug: unit.slug,
                  category: "level",
                  level,
                });
              }}
              className="w-64"
            />
            <p className="flex items-center gap-1.5 text-text-dim">
              Each level costs
              <CostIcon className="size-4" />
              <span className="text-credit-soft">{unit.levelCost}</span>
            </p>
          </div>
        </section>

        <section aria-label="Tech">
          <SectionTab>Tech</SectionTab>
          <p className="mt-3 text-text-dim">
            {unit.name} can carry {unit.techSlots} at once, and each one on it
            makes the next cost {TECH_PRICE_STEP} more.{" "}
            <span aria-live="polite">
              {loadout.techs.length} of {unit.techSlots} picked.
            </span>
          </p>
          <ul className="mt-4 grid gap-1.5 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {unit.techs.map((tech) => {
              const selected = loadout.techs.includes(tech);

              return (
                <li key={tech.id}>
                  <LabOption
                    name={tech.name}
                    description={tech.description}
                    icon={tech.icon}
                    art="tech"
                    cost={getTechPrice(tech, loadout)}
                    selected={selected}
                    unavailable={techsFull && !selected}
                    onToggle={() => toggleTech(tech)}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Reinforcements">
          <SectionTab>Reinforcements</SectionTab>
          <p className="mt-3 text-text-dim">
            The cards that change {unit.name}&apos;s stats or prices, and the
            army upgrades that reach it. A card with a counter can be taken more
            than once.
          </p>
          <ul className="mt-4 grid gap-1.5 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {reinforcements.map((reinforcement) => {
              const copies = loadout.reinforcements.filter(
                (other) => other === reinforcement,
              ).length;

              return (
                <li key={reinforcement.id}>
                  <LabOption
                    name={reinforcement.name}
                    description={reinforcement.description}
                    icon={reinforcement.icon}
                    art={artOf(reinforcement)}
                    cost={reinforcement.cost}
                    selected={copies > 0}
                    onToggle={() =>
                      setCopies(reinforcement, copies > 0 ? 0 : 1)
                    }
                    copies={reinforcement.repeatable ? copies : undefined}
                    onCopies={(next) => setCopies(reinforcement, next)}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Items">
          <SectionTab>Items</SectionTab>
          {itemSlots > 0 ? (
            <>
              <p className="mt-3 text-text-dim">
                {itemSlots > 1
                  ? `Equipment Expansion lets ${unit.name} mount ${itemSlots} items. `
                  : `${unit.name} mounts one item, or two with the Equipment Expansion army upgrade. `}
                <span aria-live="polite">
                  {loadout.items.length} of {itemSlots} mounted.
                </span>
              </p>
              <div className="mt-4">
                <LabItems
                  items={items}
                  mounted={loadout.items}
                  onToggle={toggleItem}
                />
              </div>
            </>
          ) : (
            <p className="mt-3 text-text-dim">
              {unit.name} cannot mount equipment.
            </p>
          )}
        </section>

        <section aria-label="Specialist">
          <SectionTab>Specialist</SectionTab>
          <p className="mt-3 text-text-dim">
            A match opens with one specialist, and it costs no supply. These are
            the ones that change {unit.name}.
          </p>
          <ul className="mt-4 grid gap-1.5 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {specialists.map((specialist) => {
              const selected = loadout.specialist === specialist;

              return (
                <li key={specialist.id}>
                  <LabOption
                    name={specialist.name}
                    description={specialist.description}
                    icon={specialist.icon}
                    art="picture"
                    selected={selected}
                    onToggle={() => {
                      note("specialist", specialist.name, !selected);
                      update(() => ({
                        specialist: selected ? undefined : specialist.id,
                      }));
                    }}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Tower Upgrades">
          <SectionTab>Tower Upgrades</SectionTab>
          <p className="mt-3 text-text-dim">
            What a commander buys at the two centers for the whole army, as far
            as it changes {unit.name}.
          </p>
          <div className="mt-4 grid gap-x-1.5 gap-y-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {CENTERS.map(({ id, label, lasts }) => (
              <div key={id}>
                <h3 className="text-xl text-ice">{label}</h3>
                <p className="text-base text-text-dim">{lasts}</p>
                <ul className="mt-2 grid gap-1.5">
                  {towerUpgrades
                    .filter((upgrade) => upgrade.center === id)
                    .map((upgrade) => {
                      const selected = loadout.towerUpgrades.includes(upgrade);
                      const ready =
                        !upgrade.after ||
                        loadout.towerUpgrades.some(
                          (other) => other.id === upgrade.after,
                        );

                      return (
                        <li key={upgrade.id}>
                          <LabOption
                            name={upgrade.name}
                            description={upgrade.description}
                            icon={upgrade.icon}
                            art="glyph"
                            cost={upgrade.cost}
                            selected={selected}
                            unavailable={!ready && !selected}
                            onToggle={() => toggleTowerUpgrade(upgrade)}
                          />
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section
        id="result"
        aria-label="Result"
        className="scroll-mt-4 lg:sticky lg:top-4"
      >
        <SectionTab>Result</SectionTab>
        <Frame className="p-4 pb-5">
          <LabResult unit={unit} build={build} />
        </Frame>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            aria-disabled={picks === NO_PICKS}
            onClick={() => {
              if (picks === NO_PICKS) return;
              setPicks(NO_PICKS);
              track("lab_loadout_cleared", { unit_slug: unit.slug });
            }}
            className={`${frameStyles({ shape: "button", tone: "raised" })} px-6 py-2 font-display text-sm uppercase text-ice transition-colors hover:text-white aria-disabled:text-text-dim/50`}
          >
            Clear loadout
          </button>
          <Link
            href={`/units/${unit.slug}`}
            className="text-sky underline-offset-4 hover:underline"
          >
            {unit.name}&apos;s page
          </Link>
        </div>

        <details className="mt-4 text-base text-text-dim">
          <summary className="cursor-pointer text-sky">
            How the numbers are worked out
          </summary>
          <div className="mt-2 flex flex-col gap-2">
            <p>
              Every number a tech, an item, a card, a specialist or a tower
              upgrade changes is read from the game&apos;s files. A level
              multiplies HP and ATK. Bonuses to one stat are added together and
              penalties are multiplied in, which is the rule the game&apos;s
              wiki gives. Decimals are dropped, as the game does.
            </p>
            <p>
              Every tech on a unit makes its next one cost {TECH_PRICE_STEP}{" "}
              more. The files do not hold that figure. It is what the game
              charges.
            </p>
            <p>
              Only what the unit panel shows is counted. A second shot, a shield
              or a burn is in the description and not in these numbers.
            </p>
          </div>
        </details>
      </section>

      {/* On a small screen the result is far below the choices, so its main
          numbers ride along at the bottom. */}
      <a
        href="#result"
        className="sticky bottom-0 z-20 -mx-4 flex items-center justify-around gap-4 border-t border-edge bg-void px-4 py-2.5 text-xl text-white tabular-nums sm:-mx-6 lg:hidden"
      >
        {/* The icons say which number is which. These say it out loud, and
            the link's name starts with the numbers that show. */}
        <span className="flex items-center gap-2">
          <GameIcon src="/ui/hp.png" className="size-5 text-sky" />
          <RunningNumber value={build.stats.hp} />
          <span className="sr-only">HP,</span>
        </span>
        <span className="flex items-center gap-2">
          <GameIcon src="/ui/atk.png" className="size-5 text-sky" />
          <RunningNumber value={build.stats.attack} />
          <span className="sr-only">ATK,</span>
        </span>
        <span className="flex items-center gap-2 font-semibold text-credit">
          <CostIcon className="size-5" />
          <RunningNumber value={build.cost.total} />
          <span className="sr-only">supply. Go to the result</span>
        </span>
      </a>
    </div>
  );
}
