import assert from "node:assert/strict";
import { test } from "node:test";
import { asOneBoardPage } from "../../lib/board/visits.ts";

const SITE = "https://www.guidebellum.com";

/** An event as PostHog hands it over, at an address of the site. */
function at(
  path: string,
  event: string,
  properties: Record<string, unknown> = {},
): { event: string; properties: Record<string, unknown> } {
  return {
    event,
    properties: {
      $current_url: SITE + path,
      $pathname: path.split(/[?#]/)[0],
      ...properties,
    },
  };
}

test("a page view that arrives on a shared board is kept and counts for the board page", () => {
  const seen = asOneBoardPage(
    at("/board/1AACAKQA", "$pageview", {
      navigation_type: "pushState",
      $prev_pageview_pathname: "/units/crawler",
    }),
  );

  assert.equal(seen?.event, "$pageview");
  assert.equal(seen?.properties.$pathname, "/board");
  assert.equal(seen?.properties.$current_url, `${SITE}/board`);
  assert.equal(seen?.properties.$prev_pageview_pathname, "/units/crawler");
});

test("the first page view of a visit that opens a shared board is kept", () => {
  const seen = asOneBoardPage(at("/board/1AACAKQA", "$pageview"));

  assert.equal(seen?.properties.$pathname, "/board");
});

test("a page view that is only an edit of the board is not sent", () => {
  assert.equal(
    asOneBoardPage(
      at("/board/1AACAKQA", "$pageview", {
        navigation_type: "replaceState",
        $prev_pageview_pathname: "/board",
      }),
    ),
    null,
  );
  assert.equal(
    asOneBoardPage(
      at("/board/1AAEAKTgU6rA", "$pageview", {
        navigation_type: "replaceState",
        $prev_pageview_pathname: "/board/1AACAKQA",
      }),
    ),
    null,
  );
});

test("coming back to the board from another page is a page view", () => {
  // Back and Forward reach PostHog as an address replaced, as an edit does.
  const seen = asOneBoardPage(
    at("/board/1AACAKQA", "$pageview", {
      navigation_type: "replaceState",
      $prev_pageview_pathname: "/",
    }),
  );

  assert.equal(seen?.event, "$pageview");
  assert.equal(seen?.properties.$pathname, "/board");
  assert.equal(seen?.properties.$prev_pageview_pathname, "/");
});

test("a page view from one board address to another is not sent", () => {
  // The header's own tab picked on the board goes to the bare address first.
  assert.equal(
    asOneBoardPage(
      at("/board", "$pageview", {
        navigation_type: "pushState",
        $prev_pageview_pathname: "/board/1AACAKQA",
      }),
    ),
    null,
  );
});

test("a page view that replaced the address anywhere else is kept as it is", () => {
  const event = at("/units/crawler", "$pageview", {
    navigation_type: "replaceState",
  });

  assert.deepEqual(asOneBoardPage(event), event);
});

test("what a visitor does on a shared board counts for the board page", () => {
  const seen = asOneBoardPage(
    at("/board/1AACAKQA", "board_squad_placed", {
      board_id: "1v1",
      unit_slug: "crawler",
      side: "yours",
    }),
  );

  assert.deepEqual(seen, {
    event: "board_squad_placed",
    properties: {
      $current_url: `${SITE}/board`,
      $pathname: "/board",
      board_id: "1v1",
      unit_slug: "crawler",
      side: "yours",
    },
  });
});

test("the page left and the page a visit began on count for the board page", () => {
  const seen = asOneBoardPage(
    at("/units/crawler", "$pageview", {
      navigation_type: "pushState",
      $prev_pageview_pathname: "/board/1AACAKQA",
      $session_entry_pathname: "/board/1AACAKQA",
      $session_entry_url: `${SITE}/board/1AACAKQA?from=discord`,
    }),
  );

  assert.equal(seen?.properties.$pathname, "/units/crawler");
  assert.equal(seen?.properties.$prev_pageview_pathname, "/board");
  assert.equal(seen?.properties.$session_entry_pathname, "/board");
  assert.equal(
    seen?.properties.$session_entry_url,
    `${SITE}/board?from=discord`,
  );
});

test("an event anywhere else is handed back untouched", () => {
  const event = at("/units/crawler", "filter_toggled", { filter: "role" });
  const before = structuredClone(event);

  assert.deepEqual(asOneBoardPage(event), event);
  assert.deepEqual(event, before);
});

test("the address keeps where the site is and what follows the path", () => {
  const seen = asOneBoardPage(
    at("/board/1AACAKQA?utm_source=discord#top", "$pageleave"),
  );

  assert.equal(
    seen?.properties.$current_url,
    `${SITE}/board?utm_source=discord#top`,
  );
  assert.equal(seen?.properties.$pathname, "/board");
});

test("a page whose name only starts like the board's is left alone", () => {
  const event = at("/board-picture/1/1AACAKQA", "$pageview");

  assert.deepEqual(asOneBoardPage(event), event);
});

test("the event it was given is not changed", () => {
  const event = at("/board/1AACAKQA", "$autocapture");
  const before = structuredClone(event);

  asOneBoardPage(event);

  assert.deepEqual(event, before);
});

test("an address that cannot be read is left as it is", () => {
  const seen = asOneBoardPage({
    event: "$autocapture",
    properties: {
      $current_url: "not an address",
      $pathname: "/board/1AACAKQA",
    },
  });

  assert.equal(seen?.properties.$current_url, "not an address");
  assert.equal(seen?.properties.$pathname, "/board");
});
