import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import { keepScore, keptScores } from "../../lib/strategies/voted-scores.ts";

const MINUTE = 60 * 1000;

/** A browser's storage for the tab, as far as these need it. */
function storage(): Storage {
  const held = new Map<string, string>();

  return {
    getItem: (key: string) => held.get(key) ?? null,
    setItem: (key: string, value: string) => void held.set(key, value),
  } as Storage;
}

beforeEach(() => {
  globalThis.sessionStorage = storage();
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-12T12:00:00Z") });
});

test("a score kept after a vote is read back, the latest of each", () => {
  keepScore("Strategy01", 5);
  keepScore("Strategy02", -1);
  keepScore("Strategy01", 4);

  assert.deepEqual(keptScores(), { Strategy01: 4, Strategy02: -1 });
});

test("a kept score is dropped once the site's own has caught up", () => {
  keepScore("Strategy01", 5);
  mock.timers.tick(4 * MINUTE);
  keepScore("Strategy02", 2);

  mock.timers.tick(2 * MINUTE - 1);
  assert.deepEqual(keptScores(), { Strategy01: 5, Strategy02: 2 });

  mock.timers.tick(1);
  assert.deepEqual(keptScores(), { Strategy02: 2 });
});

test("what is kept and is no score is left out, and nothing is thrown", () => {
  for (const kept of [
    "",
    "nonsense",
    "[1]",
    "null",
    '{"a":1,"b":{"score":"3","at":0}}',
  ]) {
    sessionStorage.setItem("gb_voted_scores", kept);
    assert.deepEqual(keptScores(), {});
  }
});

test("a browser that keeps nothing changes nothing", () => {
  const refuses = () => {
    throw new Error("No storage here.");
  };
  globalThis.sessionStorage = Object.assign(storage(), {
    getItem: refuses,
    setItem: refuses,
  });

  keepScore("Strategy01", 5);
  assert.deepEqual(keptScores(), {});
});
