import assert from "node:assert/strict";
import { test } from "node:test";

import {
  cleanDescription,
  descriptionLength,
  readDescription,
  sameDescription,
  wordsOf,
  type Piece,
} from "../../lib/strategies/description.ts";
import {
  checkTitleAndDescription,
  sameWords,
  sayProblem,
} from "../../lib/strategies/rules.ts";

const text = (words: string, ...marks: string[]): Piece => ({
  type: "text",
  ...(marks.length > 0 && { marks: marks.map((type) => ({ type })) }),
  text: words,
});
const line = (...content: Piece[]): Piece => ({ type: "paragraph", content });
const item = (...content: Piece[]): Piece => ({ type: "listItem", content });
const kept = (...content: unknown[]) =>
  JSON.stringify({ type: "doc", content });

/** One of everything, as the editor would send it. */
const FULL = kept(
  {
    type: "heading",
    attrs: { level: 3 },
    content: [text("Opening")],
  },
  line(text("Two "), text("Marksmen", "bold"), text(" back", "bold", "italic")),
  {
    type: "bulletList",
    content: [item(line(text("Wall"))), item(line(text("Wasp")))],
  },
  {
    type: "orderedList",
    attrs: { start: 4 },
    content: [item(line(text("Vulcan"), { type: "hardBreak" }, text("late")))],
  },
);

test("a description keeps its headings, lists, bold and italic", () => {
  assert.equal(cleanDescription(FULL), FULL);
  assert.deepEqual(readDescription(FULL), JSON.parse(FULL));
  // Cleaned twice is cleaned once.
  assert.equal(cleanDescription(cleanDescription(FULL)), FULL);
});

test("what looks like markup is kept as it was typed", () => {
  const typed = "# 1 rule, *no* <b>giants</b> & --- [x](y)";

  assert.equal(wordsOf(readDescription(kept(line(text(typed))))), typed);
});

test("nothing a description cannot hold gets in", () => {
  const sent = kept(
    { type: "image", attrs: { src: "https://a.b/c.png" } },
    { type: "toString", content: [text("x")] },
    {
      type: "paragraph",
      attrs: { onclick: "x()" },
      content: [
        { ...text("a"), marks: [{ type: "link", attrs: { href: "x" } }] },
        { type: "paragraph", content: [text("inside a line")] },
        { type: "text", text: 5 },
        { type: "text", text: "b\u0000\u202e" },
        null,
      ],
    },
    { type: "heading", attrs: { level: 1 }, content: [text("Big")] },
    { type: "bulletList", content: [line(text("no item"))] },
    {
      type: "orderedList",
      attrs: { start: -2 },
      content: [item(line(text("c")))],
    },
  );

  assert.deepEqual(JSON.parse(cleanDescription(sent)).content, [
    line(text("a"), text("b")),
    { type: "heading", attrs: { level: 3 }, content: [text("Big")] },
    { type: "orderedList", content: [item(line(text("c")))] },
  ]);
});

test("a description with no word in it is none", () => {
  const empty = { type: "paragraph" };
  const list = { type: "bulletList", content: [item(empty)] };

  for (const sent of [kept(), kept(empty, empty), kept(list), kept(5), ""]) {
    assert.equal(cleanDescription(sent), "", sent);
  }
  // Empty lines go from its ends and stay between its words.
  const wall = line(text("Wall"));
  assert.equal(
    cleanDescription(kept(empty, wall, empty, wall, empty)),
    kept(wall, empty, wall),
  );
});

test("a description from before the editor reads as it was typed", () => {
  const before = "Two walls.\nThen giants.\n\n- Save for Vulcan";

  assert.equal(cleanDescription(before), before);
  assert.deepEqual(readDescription(before).content, [
    line(text("Two walls."), { type: "hardBreak" }, text("Then giants.")),
    line(text("- Save for Vulcan")),
  ]);
  // Text that only looks like a document is text.
  for (const odd of ["{", '{"type":"doc"}', "{walls} first"]) {
    assert.equal(cleanDescription(odd), odd);
    assert.equal(wordsOf(readDescription(odd)), odd);
  }
});

test("the words of a description are counted, and not how they look", () => {
  assert.equal(descriptionLength(""), 0);
  assert.equal(descriptionLength(kept(line(text("walls", "bold")))), 5);
  // A line, or an item, counts as one character more.
  assert.equal(descriptionLength(kept(line(text("ab")), line(text("cd")))), 5);

  const check = (description: string) =>
    checkTitleAndDescription({ title: "abc", description });
  assert.equal(check(kept(line(text("x".repeat(4000), "bold")))).ok, true);
  assert.equal(check(kept(line(text("x".repeat(4001))))).ok, false);
  // However few its words, what is kept has an end too.
  const item1 = item(line(text("x")));
  assert.equal(
    check(kept({ type: "bulletList", content: Array(900).fill(item1) })).ok,
    false,
  );
});

test("a description typed back to what is saved is no change", () => {
  // The editor says more of a list than the site keeps.
  const typed = kept({
    type: "orderedList",
    attrs: { start: 1, type: null },
    content: [item(line(text("Wall")))],
  });
  assert.notEqual(typed, cleanDescription(typed));
  assert.ok(sameDescription(typed, cleanDescription(typed)));

  // So does one from before there was an editor, and an empty line at the end.
  const old = "Hold the middle.\nThen push.\n\nWait for round 4.";
  const opened = kept(
    line(text("Hold the middle."), { type: "hardBreak" }, text("Then push.")),
    line(text("Wait for round 4.")),
    { type: "paragraph" },
  );
  assert.ok(sameDescription(old, opened));
  assert.ok(sameDescription("", kept({ type: "paragraph" })));

  assert.ok(!sameDescription(old, `${old}!`));
  assert.ok(
    !sameDescription(
      kept(line(text("Wall"))),
      kept(line(text("Wall", "bold"))),
    ),
  );
});

test("a title counts as changed by what would be kept of it", () => {
  const words = { title: "Fortress wall", description: "" };

  assert.ok(sameWords(words, { ...words, title: " Fortress  wall " }));
  assert.ok(!sameWords(words, { ...words, title: "Fortress walls" }));
  assert.ok(!sameWords(words, { ...words, description: "Hold." }));
});

test("a problem away from its field says which one it is about", () => {
  const said = (title: string, description: string) => {
    const checked = checkTitleAndDescription({ title, description });
    assert.ok(!checked.ok);
    return sayProblem({ error: checked.message, field: checked.field });
  };

  assert.equal(said("ab", ""), "Title: 3 to 80 characters.");
  assert.equal(
    said("Wall", "x".repeat(4001)),
    "Description: Up to 4,000 characters.",
  );
  assert.equal(sayProblem({ error: "Slow down." }), "Slow down.");
});
