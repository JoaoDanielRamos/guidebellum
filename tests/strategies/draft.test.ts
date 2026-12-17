import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  dropDraft,
  putBack,
  takeAway,
  useDraft,
} from "../../lib/strategies/draft.ts";

const NOTHING = { title: "", description: "" };
const held = new Map<string, string>();

globalThis.window = {
  localStorage: {
    getItem: (key: string) => held.get(key) ?? null,
    setItem: (key: string, value: string) => void held.set(key, value),
    removeItem: (key: string) => void held.delete(key),
  },
} as unknown as typeof window;

/** Types a title for a strategy, or for a new board, as the planner does. */
function type(title: string, strategy?: string) {
  function Planner() {
    const [, keep] = useDraft(strategy, NOTHING);
    keep({ title, description: "" });
    return null;
  }
  renderToStaticMarkup(createElement(Planner));
}

/** The titles the browser keeps, whatever they are kept under. */
const kept = () =>
  [...held.values()].map((text) => JSON.parse(text).title).sort();

beforeEach(() => {
  takeAway();
  dropDraft("one");
  dropDraft("two");
});

test("a change to a strategy leaves the words of a new board alone", () => {
  type("My new plan");
  type("A typo less", "one");

  assert.deepEqual(kept(), ["A typo less", "My new plan"]);
  assert.equal(takeAway()?.title, "My new plan");
});

test("saving lets go of the words of that strategy and of no other", () => {
  type("My new plan");
  type("Still typing", "two");

  dropDraft("one");
  assert.deepEqual(kept(), ["My new plan", "Still typing"]);

  dropDraft("two");
  assert.deepEqual(kept(), ["My new plan"]);
});

test("what was typed since a save was sent is kept", () => {
  type("Sent and changed since", "one");
  dropDraft("one", { title: "Sent", description: "" });
  assert.deepEqual(kept(), ["Sent and changed since"]);

  dropDraft("one", { title: "Sent and changed since", description: "" });
  assert.deepEqual(kept(), []);
});

test("Undo brings back what New Strategy took, unless more was typed", () => {
  type("Before");
  const taken = takeAway();
  assert.deepEqual(kept(), []);

  putBack(taken!);
  assert.deepEqual(kept(), ["Before"]);

  type("After");
  putBack(taken!);
  assert.deepEqual(kept(), ["After"]);
});
