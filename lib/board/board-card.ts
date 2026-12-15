import { VOID } from "../site/site.ts";
import { PICTURE } from "./picture-size.ts";

/** What a card says of one board. Addresses are whole, with the site's own in front. */
export type BoardCard = {
  /** The board's name, with the site's name after it. */
  title: string;
  description: string;
  /** Where the board is, and where the page is that search engines are pointed at. */
  address: string;
  page: string;
  /**
   * Where a person who was sent the card can open the board. Not the
   * board's own address, which would send the same browser the card again,
   * but the page's with the layout as text after a `#`.
   */
  open: string;
  /** The board's picture, and what it shows, in words. */
  picture: string;
  alt: string;
  /** What every page says of the site. See `SHARED` in `lib/site/site.ts`. */
  site: { siteName: string; locale: string; type: string };
};

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

function escaped(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ESCAPES[character]);
}

/**
 * The page an app is sent when it fetches a board's link to preview it:
 * the tags a preview is made of and next to nothing else. A browser never
 * gets it. See `lib/site/link-previewers.ts`.
 *
 * The tags are the ones the site's pages have, so that a board's link
 * looks like any other of the site's where it is pasted.
 */
export function boardCardPage(card: BoardCard): string {
  const title = escaped(card.title);
  const description = escaped(card.description);
  const address = escaped(card.address);
  const picture = escaped(card.picture);
  const alt = escaped(card.alt);
  const tags = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta name="theme-color" content="${VOID}">`,
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${escaped(card.page)}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${address}">`,
    `<meta property="og:site_name" content="${escaped(card.site.siteName)}">`,
    `<meta property="og:locale" content="${escaped(card.site.locale)}">`,
    `<meta property="og:image" content="${picture}">`,
    `<meta property="og:image:width" content="${PICTURE.width}">`,
    `<meta property="og:image:height" content="${PICTURE.height}">`,
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta property="og:type" content="${escaped(card.site.type)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image" content="${picture}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
    `<meta name="twitter:image:width" content="${PICTURE.width}">`,
    `<meta name="twitter:image:height" content="${PICTURE.height}">`,
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" href="/icon.svg" type="image/svg+xml">',
  ];

  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    ...tags,
    "</head>",
    "<body>",
    `<p><a href="${escaped(card.open)}">${title}</a></p>`,
    `<p>${description}</p>`,
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
