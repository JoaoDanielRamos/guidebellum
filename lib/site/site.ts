/**
 * The site's name. The share picture makes room for it as wide as it is: see
 * `ROW` in `lib/board/bar.ts`.
 */
export const NAME = "Guidebellum";

/** What the site is, under its name and in search results. */
export const TAGLINE =
  "The unofficial field manual for competitive Mechabellum.";

/** A page's title, as a browser's tab and a search result show it. */
export function titled(page: string): string {
  return `${page} | ${NAME}`;
}

/** The address the site is served at, with no slash at the end. */
export const SITE_URL = "https://www.guidebellum.com";

/** That address as it is written out for people. */
export const DOMAIN = new URL(SITE_URL).hostname.replace("www.", "");

/**
 * The site's darkest colour, where no class can say it: `--color-void` in
 * `app/globals.css`.
 */
export const VOID = "#0b0d13";

/**
 * What every page says of the site where a link to it is shared, and a
 * board's card with them. See `lib/board/board-card.ts`.
 */
export const SHARED = {
  type: "website",
  siteName: NAME,
  locale: "en_US",
} as const;

/**
 * The way down to a page from its section, as structured data. A search
 * result can show it in place of the page's address.
 */
export function breadcrumbs(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${SITE_URL}${path}`,
    })),
  };
}
