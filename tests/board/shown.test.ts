import assert from "node:assert/strict";
import { test } from "node:test";
import { shownOf, stepFor } from "../../lib/board/shown.ts";

const FRIENDS = "1v1/solo/crawler.12.40";
const MINE = "1v1/solo/fang.20.50";
const NOTHING = { linked: undefined, hash: "", kept: null, last: undefined };

test("a link opens the board it was copied from, whatever is kept here", () => {
  assert.equal(shownOf({ ...NOTHING, linked: FRIENDS, kept: MINE }), FRIENDS);
  assert.equal(
    shownOf({ linked: FRIENDS, hash: MINE, kept: MINE, last: MINE }),
    FRIENDS,
  );
});

test("a link from before there were codes opens its board too", () => {
  assert.equal(shownOf({ ...NOTHING, hash: FRIENDS, kept: MINE }), FRIENDS);
});

test("the bare address is the board kept in this browser", () => {
  assert.equal(shownOf({ ...NOTHING, kept: MINE }), MINE);
});

test("from a friend's board the bare address leads back to one's own", () => {
  assert.equal(shownOf({ ...NOTHING, kept: MINE, last: FRIENDS }), MINE);
});

test("where no board is kept, the one that was open stays", () => {
  assert.equal(shownOf({ ...NOTHING, last: FRIENDS }), FRIENDS);
});

test("a first visit to the bare address has no layout of its own", () => {
  assert.equal(shownOf(NOTHING), "");
});

test("a code that cannot be read counts as no code", () => {
  // `linked` is nothing for such a code, and the page is the bare one.
  assert.equal(shownOf({ ...NOTHING, kept: MINE }), MINE);
  assert.equal(shownOf(NOTHING), "");
});

const AT = { shown: MINE, drawn: MINE, hash: "" };

test("an address that already has the board's code is left alone", () => {
  assert.equal(
    stepFor({ ...AT, pathname: "/board/1abc", address: "/board/1abc" }),
    "leave",
  );
  assert.equal(
    stepFor({ ...AT, pathname: "/board", address: "/board" }),
    "leave",
  );
});

test("a board that came from storage is given its code in the address", () => {
  assert.equal(
    stepFor({ ...AT, pathname: "/board", address: "/board/1abc" }),
    "write",
  );
});

test("a link from before there were codes is given the short address", () => {
  assert.equal(
    stepFor({ ...AT, hash: MINE, pathname: "/board", address: "/board/1abc" }),
    "write",
  );
  // Also where the layout is the first board, whose address is the bare one.
  assert.equal(
    stepFor({ ...AT, hash: MINE, pathname: "/board", address: "/board" }),
    "write",
  );
});

test("an address that calls for another board has it drawn before anything is written", () => {
  assert.equal(
    stepFor({
      shown: MINE,
      drawn: FRIENDS,
      hash: "",
      pathname: "/board",
      address: "/board/1friend",
    }),
    "redraw",
  );
});
