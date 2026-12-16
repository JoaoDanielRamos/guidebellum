type Section = {
  href: string;
  label: string;
  /** The label where there is no room for the full one. */
  short?: string;
  /**
   * The first parts of the paths the link is the tab for. The home page has
   * none.
   */
  segments: (string | null)[];
  /**
   * Set on a section the site has only just got. The mark goes after a release
   * or two.
   */
  isNew?: boolean;
};

/**
 * The sections of the site, in order: the tabs of the header, the links of the
 * footer and, with the Board Planner, the first pages of the sitemap.
 */
export const SECTIONS: Section[] = [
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
