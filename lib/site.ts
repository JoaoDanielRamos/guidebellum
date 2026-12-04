/** The address the site is served at, with no slash at the end. */
export const SITE_URL = "https://www.guidebellum.com";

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
