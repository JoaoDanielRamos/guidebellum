"use client";

import type { ReactNode } from "react";
import { CardCarousel } from "@/components/card-carousel";
import { FilterBar } from "@/components/filter-bar";
import { CostIcon } from "@/components/icons";
import { SectionTab } from "@/components/section-tab";
import { useFilters, type Filter } from "@/components/use-filters";

type Entry = {
  id: string;
  category: string;
  cost: number;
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

function buildFilters(sections: Section[], entries: Entry[]): Filter<Entry>[] {
  const costs = [...new Set(entries.map((entry) => entry.cost))].sort(
    (a, b) => a - b,
  );

  return [
    {
      id: "category",
      label: "Category",
      needs: "any",
      options: sections.map(({ id, label }) => ({ id, label })),
      has: (entry, id) => entry.category === id,
    },
    {
      id: "cost",
      label: "Cost",
      needs: "any",
      compact: true,
      options: costs.map((cost) => ({
        id: String(cost),
        label: cost > 0 ? String(cost) : "Free",
        icon: cost > 0 ? <CostIcon className="size-4" /> : undefined,
      })),
      has: (entry, id) => String(entry.cost) === id,
    },
  ];
}

type UpgradeListProps = {
  /** One per category, in the order they are shown. */
  sections: Section[];
};

/** The cards of every category under one filter menu, a row to each category. */
export function UpgradeList({ sections }: UpgradeListProps) {
  const entries = sections.flatMap((section) =>
    section.groups.flatMap((group) => group.entries),
  );
  const filters = useFilters(entries, buildFilters(sections, entries));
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
