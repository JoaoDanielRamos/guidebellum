import assert from "node:assert/strict";
import { test } from "node:test";

import { isTestCopy } from "../../lib/site/test-copy.ts";

test("takes a preview for a test copy of the site", () => {
  assert.equal(isTestCopy("preview"), true);
});

test("takes the real site, and a developer's machine, for what they are", () => {
  assert.equal(isTestCopy("production"), false);
  assert.equal(isTestCopy("development"), false);
  assert.equal(isTestCopy(undefined), false);
  assert.equal(isTestCopy(""), false);
});
