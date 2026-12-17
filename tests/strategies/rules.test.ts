import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  packLayout,
  unpackLayout,
  type CodeTables,
} from "../../lib/board/code.ts";
import { EVERY_PART } from "../../lib/board/every-part.ts";
import { withoutGone } from "../../lib/board/layout.ts";
import { newId } from "../../lib/site/ids.ts";
import { lengthOf } from "../../lib/site/text.ts";
import {
  canTakePart,
  changesTo,
  checkTitleAndDescription,
  comesWithBoard,
  DAILY_CAP,
  decodeCursor,
  DESCRIPTION_KEPT_MAX,
  DESCRIPTION_MAX,
  encodeCursor,
  isStrategyId,
  isVote,
  listQueryString,
  IDS_AT_ONCE,
  PAGE_SIZE,
  readBoard,
  readIds,
  readListQuery,
  strategyIdIn,
  TITLE,
} from "../../lib/strategies/rules.ts";

const tables: CodeTables = JSON.parse(
  readFileSync(new URL("../../data/board-codes.json", import.meta.url), "utf8"),
);

test("the limits are the ones the design names", () => {
  assert.deepEqual([TITLE.min, TITLE.max], [3, 80]);
  assert.equal(DESCRIPTION_MAX, 2000);
  assert.equal(DAILY_CAP, 20);
  assert.equal(PAGE_SIZE, 24);
  assert.equal(IDS_AT_ONCE, 2 * PAGE_SIZE);
});

test("a title and a description are trimmed, and an empty description is none", () => {
  assert.deepEqual(
    checkTitleAndDescription({ title: "  Fortress wall  ", description: "  " }),
    { ok: true, title: "Fortress wall", description: null },
  );
  assert.deepEqual(
    checkTitleAndDescription({
      title: "abc",
      description: "\n  Hold the line.  \n",
    }),
    { ok: true, title: "abc", description: "Hold the line." },
  );
});

test("a title is 3 to 80 characters", () => {
  assert.equal(
    checkTitleAndDescription({ title: "ab", description: "" }).ok,
    false,
  );
  assert.equal(
    checkTitleAndDescription({ title: "  ab  ", description: "" }).ok,
    false,
  );
  assert.equal(
    checkTitleAndDescription({ title: "", description: "" }).ok,
    false,
  );
  assert.equal(
    checkTitleAndDescription({ title: "a".repeat(81), description: "" }).ok,
    false,
  );
  assert.equal(
    checkTitleAndDescription({ title: "a".repeat(80), description: "" }).ok,
    true,
  );

  const short = checkTitleAndDescription({
    title: "ab",
    description: "x".repeat(2001),
  });
  assert.equal(!short.ok && short.field, "title");
  assert.equal(!short.ok && short.message, "3 to 80 characters.");
});

test("a description is up to 2,000 characters, with its line breaks kept", () => {
  const long = checkTitleAndDescription({
    title: "abc",
    description: "x".repeat(2001),
  });
  assert.equal(!long.ok && long.field, "description");
  assert.equal(!long.ok && long.message, "Up to 2,000 characters.");

  assert.equal(
    checkTitleAndDescription({ title: "abc", description: "x".repeat(2000) })
      .ok,
    true,
  );
  assert.deepEqual(
    checkTitleAndDescription({
      title: "abc",
      description: "line one\n\nline two",
    }),
    { ok: true, title: "abc", description: "line one\n\nline two" },
  );
  // However the line breaks were sent.
  assert.deepEqual(
    checkTitleAndDescription({
      title: "abc",
      description: "line one\r\n\r\nline two\rend",
    }),
    { ok: true, title: "abc", description: "line one\n\nline two\nend" },
  );
});

test("characters are counted as the database counts them", () => {
  assert.equal(lengthOf("abc"), 3);
  assert.equal(lengthOf("🛡️"), 2);
  assert.equal(lengthOf("😀😀😀"), 3);

  // Three to the database, six to JavaScript's length.
  assert.equal(
    checkTitleAndDescription({ title: "😀😀😀", description: "" }).ok,
    true,
  );
  // Two to the database, though three to JavaScript's length.
  assert.equal(
    checkTitleAndDescription({ title: "😀x", description: "" }).ok,
    false,
  );
  assert.equal(
    checkTitleAndDescription({
      title: "😀".repeat(80),
      description: "😀".repeat(2000),
    }).ok,
    true,
  );
  assert.equal(
    checkTitleAndDescription({ title: "😀".repeat(81), description: "" }).ok,
    false,
  );
});

test("a title is one line, and neither text keeps what is no text", () => {
  assert.deepEqual(
    checkTitleAndDescription({
      title: "Fortress\n\t  wall",
      description: "a\u0000b\tc",
    }),
    { ok: true, title: "Fortress wall", description: "ab\tc" },
  );

  // A character the database refuses outright never reaches it.
  const cleaned = checkTitleAndDescription({
    title: "ab\u0000",
    description: "",
  });
  assert.equal(cleaned.ok, false);

  // Marks that turn the text around them are taken out.
  assert.deepEqual(
    checkTitleAndDescription({ title: "‮abc⁦", description: "x‭y" }),
    {
      ok: true,
      title: "abc",
      description: "xy",
    },
  );
  // The joiner inside an emoji stays.
  const family = "👨‍👩‍👧 wall";
  const kept = checkTitleAndDescription({ title: family, description: "" });
  assert.equal(kept.ok && kept.title, family);
});

test("a title or a description that is no text at all is refused, never thrown on", () => {
  const sent = { title: 5, description: ["x"] } as unknown as {
    title: string;
    description: string;
  };
  const result = checkTitleAndDescription(sent);
  assert.equal(!result.ok && result.field, "title");

  const none = { title: "abc", description: null } as unknown as {
    title: string;
    description: string;
  };
  assert.deepEqual(checkTitleAndDescription(none), {
    ok: true,
    title: "abc",
    description: null,
  });

  const odd = { title: "abc", description: 7 } as unknown as {
    title: string;
    description: string;
  };
  assert.equal(checkTitleAndDescription(odd).ok, false);
});

test("a title and a description sent as nothing at all are refused too", () => {
  const nothing = null as unknown as { title: string; description: string };
  assert.equal(checkTitleAndDescription(nothing).ok, false);
});

test("a description too large to keep is not said to be too long to read", () => {
  const line = {
    type: "paragraph",
    content: [{ type: "text", marks: [{ type: "bold" }], text: "short" }],
  };
  const description = JSON.stringify({
    type: "doc",
    content: Array.from({ length: 300 }, () => line),
  });
  assert.ok(description.length > DESCRIPTION_KEPT_MAX);

  const checked = checkTitleAndDescription({ title: "Lines", description });
  assert.ok(!checked.ok);
  assert.equal(checked.field, "description");
  assert.match(checked.message, /separate lines/);
});

test("a board is only sent when it changed", () => {
  const saved = { title: "Opening", description: "Hold.", code: "1AACKhUg" };

  assert.equal(changesTo(saved, { ...saved }), undefined);
  assert.deepEqual(changesTo(saved, { ...saved, title: "Opener" }), {
    part: "words",
    sent: { title: "Opener", description: "Hold." },
  });
  assert.deepEqual(changesTo(saved, { ...saved, code: "1AACAeXA" }), {
    part: "board",
    sent: { ...saved, code: "1AACAeXA" },
  });
  assert.equal(
    changesTo(saved, { title: "Opener", description: "", code: "1AACAeXA" })
      ?.part,
    "both",
  );
});

test("a strategy's board is read from its code, not taken on trust", () => {
  for (const code of [EVERY_PART, "1AACKhUg"]) {
    const sent = unpackLayout(code, tables)!;
    const kept = readBoard(code, tables);

    assert.ok(kept.ok);
    assert.equal(kept.board, sent.board);
    // All of it but the cannons, which the game no longer has.
    assert.deepEqual(unpackLayout(kept.code, tables), withoutGone(sent));
    assert.equal(kept.hadGone, true);
    assert.deepEqual(readBoard(kept.code, tables), {
      ...kept,
      hadGone: false,
    });
  }
});

test("a board is saved with its walls and without the cannons of before", () => {
  const kept = readBoard("1AACKhUg", tables);
  assert.ok(kept.ok);

  const { built } = unpackLayout(kept.code, tables)!;
  const wall = { ids: ["defensive-wall"], reversed: false };
  assert.deepEqual(built, { yours: wall, enemy: wall });

  // The code of before still opens as it was saved.
  const before = unpackLayout("1AACKhUg", tables)!.built;
  assert.deepEqual(before.yours.ids, ["defensive-wall", "rapid-fire-cannon"]);
});

test("one board is kept as one code, however it was sent", () => {
  // The same board reads from a code with something after its end.
  for (const tail of ["A", "AAAA", "_", "9zZ"]) {
    assert.deepEqual(
      readBoard(EVERY_PART + tail, tables),
      readBoard(EVERY_PART, tables),
      tail,
    );
  }
});

test("a board with no squad, or that is no board, is no strategy", () => {
  const layout = unpackLayout(EVERY_PART, tables)!;
  const bare = packLayout({ ...layout, squads: [] }, tables);
  assert.ok(unpackLayout(bare, tables));

  const empty = readBoard(bare, tables);
  assert.equal(!empty.ok && empty.message, "Place a squad on the board first.");

  for (const sent of [
    "",
    "zzz",
    "9AACKhUg",
    `1${"A".repeat(3000)}`,
    5,
    null,
    undefined,
    ["1AACKhUg"],
  ]) {
    const result = readBoard(sent, tables);
    assert.equal(
      !result.ok && result.message,
      "That board could not be read.",
      String(sent).slice(0, 20),
    );
  }
});

test("what Your Plan brings along is put in words", () => {
  const yourPlan = (
    specialists: number,
    lineups: number,
    reinforcements: number,
  ) => ({
    specialists: Array(specialists).fill("s"),
    lineups: Array(lineups).fill("l"),
    reinforcements: Array(reinforcements).fill("c"),
  });

  assert.deepEqual(comesWithBoard(yourPlan(2, 3, 3)), {
    what: "2 specialists, 3 starting lineups and 3 powers and support cards",
    one: false,
  });
  assert.deepEqual(comesWithBoard(yourPlan(1, 1, 1)), {
    what: "1 specialist, 1 starting lineup and 1 power or support card",
    one: false,
  });
  assert.deepEqual(comesWithBoard(yourPlan(0, 2, 1)), {
    what: "2 starting lineups and 1 power or support card",
    one: false,
  });
  assert.deepEqual(comesWithBoard(yourPlan(1, 0, 0)), {
    what: "1 specialist",
    one: true,
  });
  assert.deepEqual(comesWithBoard(yourPlan(0, 0, 4)), {
    what: "4 powers and support cards",
    one: false,
  });
  assert.equal(comesWithBoard(yourPlan(0, 0, 0)), undefined);
});

test("publishing and voting need a username and a confirmed email", () => {
  assert.equal(
    canTakePart({ username: null, emailVerified: true }),
    "no-username",
  );
  assert.equal(
    canTakePart({ username: "a", emailVerified: false }),
    "unconfirmed",
  );
  assert.equal(canTakePart({ username: "a", emailVerified: true }), "ok");
});

test("a strategy's id is ten letters and digits", () => {
  for (let count = 0; count < 200; count += 1) {
    assert.match(newId(), /^[A-Za-z0-9]{10}$/);
  }
  assert.notEqual(newId(), newId());

  assert.equal(isStrategyId("AbC123xYz0"), true);
  assert.equal(isStrategyId("AbC123xYz"), false);
  assert.equal(isStrategyId("AbC123xYz0a"), false);
  assert.equal(isStrategyId("AbC123xY-0"), false);
  assert.equal(isStrategyId(undefined), false);
});

test("the list's filters are read from its address", () => {
  const plain = { board: "all", sort: "new" };

  assert.deepEqual(readListQuery(new URLSearchParams("")), plain);
  assert.deepEqual(readListQuery(new URLSearchParams("board=1v1&sort=top")), {
    board: "1v1",
    sort: "top",
  });
  assert.deepEqual(readListQuery(new URLSearchParams("board=2v2-compact")), {
    board: "2v2-compact",
    sort: "new",
  });
  // Unknown values fall back to what the list shows by default.
  assert.deepEqual(
    readListQuery(new URLSearchParams("board=chess&sort=hot")),
    plain,
  );
  assert.deepEqual(
    readListQuery(new URLSearchParams("board=1V1&board=2v2&sort=__proto__")),
    plain,
  );
  // Links from when the list could be kept to one update show all of it.
  for (const updates of ["all", "current"]) {
    const query = readListQuery(new URLSearchParams({ updates }));
    assert.deepEqual(query, plain);
    assert.equal(listQueryString(query), "");
  }
});

test("the filters are written back with the defaults left out", () => {
  assert.equal(
    listQueryString({ board: "1v1", sort: "top" }),
    "board=1v1&sort=top",
  );
  assert.equal(listQueryString({ board: "all", sort: "new" }), "");
  assert.equal(listQueryString({ board: "2v2", sort: "new" }), "board=2v2");

  for (const text of ["", "board=2v2-compact&sort=top", "sort=top"]) {
    assert.equal(
      listQueryString(readListQuery(new URLSearchParams(text))),
      text,
    );
  }
});

test("a place in the list survives being carried in an address", () => {
  const c = {
    score: 3,
    createdAt: "2026-12-07T10:00:00.000Z",
    id: "AbC123xYz0",
  };
  assert.deepEqual(decodeCursor(encodeCursor(c)), c);

  // A strategy voted down, and a time as exact as the database keeps it.
  const low = {
    score: -12,
    createdAt: "2026-12-07T10:00:00.123456Z",
    id: "0000000000",
  };
  assert.deepEqual(decodeCursor(encodeCursor(low)), low);

  const query = {
    board: "1v1",
    sort: "top",
    after: encodeCursor(low),
  } as const;
  const address = new URLSearchParams(listQueryString(query));
  assert.deepEqual(readListQuery(address), query);
  assert.deepEqual(decodeCursor(address.get("after")!), low);
});

test("a place that is not one is no place", () => {
  const good = encodeCursor({
    score: 3,
    createdAt: "2026-12-07T10:00:00.000Z",
    id: "AbC123xYz0",
  });

  for (const text of [
    "not a cursor",
    "",
    `${good} `,
    `${good}.x`,
    good.replace("AbC123xYz0", "AbC123xYz"),
    good.replace("AbC123xYz0", "AbC123xY'0"),
    good.replace("2026-12-07", "2026-13-45"),
    good.replace("T10:00:00.000Z", "T10:00:00.000"),
    good.replace(/^3/, "3.5"),
    good.replace(/^3/, "1e9"),
    good.replace(/^3/, "99999999999"),
    good.replace(/^3/, "2147483648"),
    good.replace(/^3/, ""),
  ]) {
    assert.equal(decodeCursor(text), undefined, text);
  }
  assert.equal(decodeCursor(undefined as unknown as string), undefined);

  // A place that is none is left out of what the list is asked for.
  assert.deepEqual(readListQuery(new URLSearchParams("after=nonsense")), {
    board: "all",
    sort: "new",
  });
  assert.equal(decodeCursor(good.replace(/^3/, "-0"))?.score, 0);
});

test("the ids of an address are read each once, and all of them or none", () => {
  const a = "AbC123xYz0";
  const b = "0000000000";

  assert.deepEqual(readIds(a), [a]);
  assert.deepEqual(readIds(`${a},${b}`), [a, b]);
  assert.deepEqual(readIds(`${a},${b},${a}`), [a, b]);

  assert.equal(readIds(null), undefined);
  assert.equal(readIds(""), undefined);
  assert.equal(readIds(`${a},`), undefined);
  assert.equal(readIds(`${a}, ${b}`), undefined);
  assert.equal(readIds(`${a},nope`), undefined);
});

test("no more ids are read at once than a page ever holds", () => {
  const ids = Array.from({ length: IDS_AT_ONCE + 1 }, (_, at) =>
    String(at).padStart(10, "0"),
  );

  assert.equal(
    readIds(ids.slice(0, IDS_AT_ONCE).join(","))?.length,
    IDS_AT_ONCE,
  );
  assert.equal(readIds(ids.join(",")), undefined);
});

test("a vote is up, down or taken back, and nothing else", () => {
  for (const value of [1, -1, 0]) assert.equal(isVote(value), true);
  for (const value of [2, -2, 0.5, "1", null, undefined, true, NaN, [1]]) {
    assert.equal(isVote(value), false);
  }
});

test("a strategy's id is read out of its address, or taken as it is", () => {
  const id = "AbC123xYz0";

  for (const text of [
    id,
    `  ${id}  `,
    `guidebellum.com/strategies/${id}`,
    `https://www.guidebellum.com/strategies/${id}`,
    `https://www.guidebellum.com/strategies/${id}/`,
    `https://www.guidebellum.com/strategies/${id}?from=list#plan`,
    `/strategies/${id}`,
    `https://www.guidebellum.com/board/Xy12?strategy=${id}`,
  ]) {
    assert.equal(strategyIdIn(text), id, text);
  }
});

test("a text that names no strategy has no id in it", () => {
  for (const text of [
    "",
    "Fortress wall",
    "AbC123xYz",
    "AbC123xYz01",
    "guidebellum.com/strategies/",
    "guidebellum.com/strategies/AbC123xYz01",
    "guidebellum.com/players/AbC123xYz0",
    undefined,
    12,
  ]) {
    assert.equal(strategyIdIn(text), undefined, String(text));
  }
});
