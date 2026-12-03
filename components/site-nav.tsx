"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { frameStyles } from "@/components/frame";

type NavLink = {
  href: string;
  label: string;
  /** The label where there is no room for the full one. */
  short?: string;
  /** The first parts of the paths the link is the tab for. The home page has none. */
  segments: (string | null)[];
};

const LINKS: NavLink[] = [
  { href: "/", label: "Units", segments: [null, "units"] },
  {
    href: "/upgrades",
    label: "Powers & upgrades",
    short: "Upgrades",
    segments: ["upgrades"],
  },
  { href: "/specialists", label: "Specialists", segments: ["specialists"] },
  { href: "/lab", label: "Unit Lab", short: "Lab", segments: ["lab"] },
];

/** `segment` is the first part of the path, and is left out when not known. */
function NavTabs({ segment }: { segment?: string | null }) {
  return (
    <nav aria-label="Main">
      <ul className="flex items-end gap-1.5">
        {LINKS.map(({ href, label, short, segments }) => {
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
                })} block px-4 py-2 text-center font-display text-xs transition-colors sm:min-w-40 sm:px-8 sm:text-base ${
                  isCurrent
                    ? "text-white"
                    : "text-text-dim hover:text-white hover:before:bg-edge-bright"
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
