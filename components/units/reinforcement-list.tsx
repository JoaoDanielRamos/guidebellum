"use client";

import type { ReactNode } from "react";
import { CardCarousel } from "@/components/ui/card-carousel";
import { FilterBar } from "@/components/ui/filter-bar";
import { SectionTab } from "@/components/ui/section-tab";
import { useFilters, type Filter } from "@/components/ui/use-filters";
import { UNIT_TINTS } from "@/components/units/reinforcement-card";
import type { Reinforcement } from "@/lib/game/reinforcements";

type Entry = {
  id: string;
  category: string;
  tier: Reinforcement["tier"];
  card: ReactNode;
};

type Group = {
  id: string;
  /** Shown above the group's cards, which then stay together. */
  heading?: ReactNode;
  entries: Entry[];
};

type Section = {
  id: string;
  label: string;
  summary: string;
  groups: Group[];
};

/**
 * The levels of a card, lowest first, under the colour the game deals each
 * in. A level sets the price of most of its cards, so it stands in for a
 * filter by price, which had ten options.
 */
const TIERS: { tier: Reinforcement["tier"]; label: string }[] = [
  { tier: 1, label: "Gray" },
  { tier: 2, label: "Blue" },
  { tier: 3, label: "Yellow" },
  { tier: 4, label: "Red" },
];

function buildFilters(sections: Section[]): Filter<Entry>[] {
  return [
    {
      id: "category",
      label: "Category",
      needs: "any",
      options: sections.map(({ id, label }) => ({ id, label })),
      has: (entry, id) => entry.category === id,
    },
    {
      id: "tier",
      label: "Card Color",
      needs: "any",
      options: TIERS.map(({ tier, label }) => ({
        id: String(tier),
        label,
        icon: (
          <span
            className="size-3.5 border border-white/25"
            style={{ backgroundColor: UNIT_TINTS[tier] }}
          />
        ),
      })),
      has: (entry, id) => String(entry.tier) === id,
    },
  ];
}

type ReinforcementListProps = {
  /** One per category, in the order they are shown. */
  sections: Section[];
};

/** The cards of every category under one filter menu, a row to each category. */
export function ReinforcementList({ sections }: ReinforcementListProps) {
  const entries = sections.flatMap((section) =>
    section.groups.flatMap((group) => group.entries),
  );
  const filters = useFilters(entries, buildFilters(sections));
  const { shown } = filters;

  const isShown = (group: Group) =>
    group.entries.some((entry) => shown.has(entry));

  // A group with a heading moves as one slide. Any other card is a slide of its own.
  const toSlides = (group: Group) => {
    const cards = group.entries.filter((entry) => shown.has(entry));

    return group.heading
      ? [
          {
            id: group.id,
            content: (
              <div className="flex flex-col gap-2.5">
                {group.heading}
                <ul className="flex gap-3">
                  {cards.map((entry) => (
                    <li key={entry.id} className="flex">
                      {entry.card}
                    </li>
                  ))}
                </ul>
              </div>
            ),
          },
        ]
      : cards.map((entry) => ({ id: entry.id, content: entry.card }));
  };

  return (
    <>
      <FilterBar
        filters={filters}
        total={entries.length}
        noun="powers and upgrades"
        className="mt-5"
      />

      {shown.size === 0 && (
        <p className="mt-6 text-xl text-text">
          No powers or upgrades match these filters.
        </p>
      )}

      {sections
        .filter((section) => section.groups.some(isShown))
        .map((section) => (
          <section key={section.id} aria-label={section.label} className="mt-8">
            <SectionTab>{section.label}</SectionTab>
            <CardCarousel
              label={section.label}
              caption={section.summary}
              slides={section.groups.filter(isShown).flatMap(toSlides)}
            />
          </section>
        ))}
    </>
  );
}
