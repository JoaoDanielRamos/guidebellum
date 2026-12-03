"use client";

import type { ReactNode } from "react";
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
  /** Shown beside the group's cards. */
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

/** The cards of every category under one filter menu. */
export function UpgradeList({ sections }: UpgradeListProps) {
  const entries = sections.flatMap((section) =>
    section.groups.flatMap((group) => group.entries),
  );
  const filters = useFilters(entries, buildFilters(sections, entries));
  const { shown } = filters;

  const isShown = (group: Group) =>
    group.entries.some((entry) => shown.has(entry));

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

      {sections.map((section) => (
        <section
          key={section.id}
          aria-label={section.label}
          hidden={!section.groups.some(isShown)}
          className="mt-8"
        >
          <SectionTab>{section.label}</SectionTab>
          <p className="mt-3 text-text-dim">{section.summary}</p>

          <div className="mt-4 flex flex-col gap-3">
            {section.groups.map((group) => (
              <div
                key={group.id}
                hidden={!isShown(group)}
                className={
                  group.heading
                    ? "grid gap-x-4 gap-y-2 border-t border-edge/40 pt-3 md:grid-cols-[10rem_minmax(0,1fr)]"
                    : undefined
                }
              >
                {group.heading}
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {group.entries.map((entry) => (
                    <li key={entry.id} hidden={!shown.has(entry)}>
                      {entry.card}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
