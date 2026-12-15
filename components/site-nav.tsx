"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { frameStyles } from "@/components/ui/frame";

type NavLink = {
  href: string;
  label: string;
  /** The label where there is no room for the full one. */
  short?: string;
  /** The first parts of the paths the link is the tab for. The home page has none. */
  segments: (string | null)[];
  /** Set on a section the site has only just got. The mark goes after a release or two. */
  isNew?: boolean;
};

const LINKS: NavLink[] = [
  { href: "/", label: "Units", segments: [null, "units"] },
  {
    href: "/upgrades",
    label: "Powers & Upgrades",
    short: "Upgrades",
    segments: ["upgrades"],
  },
  { href: "/specialists", label: "Specialists", segments: ["specialists"] },
  { href: "/lab", label: "Unit Lab", short: "Lab", segments: ["lab"] },
  // A player's page lists strategies, and the Board Planner is where one is
  // made: New Strategy on the list opens it. Both belong to this tab.
  {
    href: "/strategies",
    label: "Strategies",
    segments: ["strategies", "players", "board"],
    isNew: true,
  },
];

/** `segment` is the first part of the path, and is left out when not known. */
function NavTabs({ segment }: { segment?: string | null }) {
  return (
    <nav aria-label="Main">
      {/* On a phone the tabs can be wider than the screen, so the row scrolls. The padding keeps a focus ring from being cut off by that. */}
      <ul className="-mx-1 -mt-1 flex items-end gap-0.5 overflow-x-auto px-1 pt-1 [scrollbar-width:none] sm:gap-1.5">
        {LINKS.map(({ href, label, short, segments, isNew }) => {
          const isCurrent =
            segment !== undefined && segments.includes(segment);

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={`${frameStyles({
                  shape: "tab",
                  tone: isCurrent ? "active" : "raised",
                })} block px-1.5 py-2 text-center font-display text-xs whitespace-nowrap transition-colors sm:px-3 sm:text-sm lg:min-w-40 lg:px-8 lg:text-base ${
                  isCurrent
                    ? "text-white"
                    : `${isNew ? "text-sky" : "text-text-dim"} hover:text-white hover:before:bg-edge-bright`
                }`}
              >
                {short ? (
                  <>
                    <span className="sm:hidden">{short}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </>
                ) : (
                  label
                )}
                {isNew && (
                  // A phone has no room for it: the tab's own colour says it there.
                  <span className="ml-2 hidden align-middle text-[0.55rem] tracking-widest text-credit-soft sm:inline">
                    NEW
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The site's sections as tabs, with the one the visitor is in lit up. */
export function SiteNav() {
  return <NavTabs segment={useSelectedLayoutSegment()} />;
}

/** The same tabs with none lit, for while the path is not known yet. */
export function SiteNavFallback() {
  return <NavTabs />;
}
