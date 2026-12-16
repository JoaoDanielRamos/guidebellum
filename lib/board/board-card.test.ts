import assert from "node:assert/strict";
import { test } from "node:test";
import { boardCardPage } from "./board-card.ts";

const CARD = {
  title: "2v2 Compact Board | Guidebellum",
  description: "Open it to move the squads, change tech and see every range.",
  address: "https://www.guidebellum.com/board/1QAYAGQAEYgA",
  page: "https://www.guidebellum.com/board",
  open: "/board#2v2-compact/left/crawler.12.40_fang.20.44",
  picture: "https://www.guidebellum.com/board-picture/1/1QAYAGQAEYgA",
  alt: "A Mechabellum board on Guidebellum. 2v2 Compact Board: 12 squads.",
  site: { siteName: "Guidebellum", locale: "en_US", type: "website" },
};

/** What the page has for a tag, by the name or property it goes by. */
function tagsOf(page: string): Map<string, string> {
  const head = page.slice(0, page.indexOf("</head>"));
  const tags = new Map<string, string>();

  for (const [, , name, content] of head.matchAll(
    /<meta (name|property)="([^"]+)" content="([^"]*)">/g,
  )) {
    tags.set(name, content);
  }

  return tags;
}

test("a card says in its head all that a link's preview is made of", () => {
  const page = boardCardPage(CARD);

  assert.deepEqual(Object.fromEntries(tagsOf(page)), {
    viewport: "width=device-width, initial-scale=1",
    "theme-color": "#0b0d13",
    description: CARD.description,
    "og:title": CARD.title,
    "og:description": CARD.description,
    "og:url": CARD.address,
    "og:site_name": "Guidebellum",
    "og:locale": "en_US",
    "og:image": CARD.picture,
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": CARD.alt,
    "og:type": "website",
    "twitter:card": "summary_large_image",
    "twitter:title": CARD.title,
    "twitter:description": CARD.description,
    "twitter:image": CARD.picture,
    "twitter:image:alt": CARD.alt,
    "twitter:image:width": "1200",
    "twitter:image:height": "630",
  });
  assert.match(
    page,
    /^<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">/,
  );
  assert.ok(page.includes(`<title>${CARD.title}</title>`));
});

test("a card points search engines at the page and not at the one board", () => {
  assert.ok(
    boardCardPage(CARD).includes(`<link rel="canonical" href="${CARD.page}">`),
  );
});

test("a card has the site's icon, which some apps show beside the name", () => {
  const page = boardCardPage(CARD);

  assert.ok(
    page.includes('<link rel="icon" href="/favicon.ico" sizes="48x48">'),
  );
  assert.ok(
    page.includes('<link rel="icon" href="/icon.svg" type="image/svg+xml">'),
  );
});

test("a person who lands on a card finds a way to the board that leads to no card", () => {
  // The board's own address would bring whatever was sent the card back to
  // it. The page's address with the layout after a `#` is the page for all.
  const page = boardCardPage(CARD);
  const body = page.slice(page.indexOf("<body>"));

  assert.ok(body.includes(`<a href="${CARD.open}">`));
  assert.ok(!body.includes(`href="${CARD.address}"`));
  assert.ok(body.includes(CARD.title));
});

test("what a card is given is text, never markup", () => {
  const page = boardCardPage({
    ...CARD,
    title: `Tom & "Jerry" <script>alert(1)</script>`,
    address: `https://www.guidebellum.com/board/a"><script>x</script>`,
    open: `/board#a"><script>y</script>`,
  });

  assert.ok(!page.includes("<script"));
  assert.ok(
    page.includes(
      "<title>Tom &amp; &quot;Jerry&quot; &lt;script&gt;alert(1)&lt;/script&gt;</title>",
    ),
  );
  assert.ok(
    page.includes(
      'content="https://www.guidebellum.com/board/a&quot;&gt;&lt;script&gt;x&lt;/script&gt;"',
    ),
  );
  assert.ok(
    page.includes('href="/board#a&quot;&gt;&lt;script&gt;y&lt;/script&gt;"'),
  );
});
