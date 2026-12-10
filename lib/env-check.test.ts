import assert from "node:assert/strict";
import { test } from "node:test";

import { ENV_NAMES, missingEnv } from "./env-check.ts";

test("an empty setting is a missing one", () => {
  assert.deepEqual(missingEnv(["A", "B"], { A: "x", B: "" }), ["B"]);
});

test("a setting that is not there, or is only spaces, is missing", () => {
  assert.deepEqual(missingEnv(["A", "B", "C"], { B: "  ", C: "x" }), [
    "A",
    "B",
  ]);
});

test("nothing is missing when every name has a value", () => {
  assert.deepEqual(missingEnv(["A", "B"], { A: "x", B: "y", C: "" }), []);
});

test("the missing names come in the order they were asked for", () => {
  assert.deepEqual(missingEnv(["C", "A", "B"], {}), ["C", "A", "B"]);
});

test("every setting has one name", () => {
  assert.equal(new Set(ENV_NAMES).size, ENV_NAMES.length);
});
