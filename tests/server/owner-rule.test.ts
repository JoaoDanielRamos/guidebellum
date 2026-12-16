import assert from "node:assert/strict";
import { test } from "node:test";

import { isOwner } from "../../lib/server/owner-rule.ts";
import { isRecentSignIn } from "../../lib/accounts/rules.ts";

const owner = { email: "owner@example.com", emailVerified: true };

test("the owner is the confirmed account with the owner's email", () => {
  assert.equal(isOwner(owner, "owner@example.com"), true);
  assert.equal(isOwner({ ...owner, emailVerified: false }, owner.email), false);
  assert.equal(isOwner(null, "owner@example.com"), false);
  assert.equal(isOwner(undefined, "owner@example.com"), false);
});

test("spaces and capitals in the setting or the account change nothing", () => {
  assert.equal(isOwner(owner, "  Owner@Example.COM \n"), true);
  assert.equal(
    isOwner({ ...owner, email: "OWNER@example.com" }, "owner@example.com"),
    true,
  );
});

test("a setting that is missing or empty means nobody, never everybody", () => {
  assert.equal(isOwner(owner, undefined), false);
  assert.equal(isOwner(owner, ""), false);
  assert.equal(isOwner(owner, "   \n"), false);
  assert.equal(isOwner({ email: "", emailVerified: true }, ""), false);
  assert.equal(isOwner({ email: "", emailVerified: true }, undefined), false);
  assert.equal(isOwner({ email: " ", emailVerified: true }, " "), false);
});

test("an email that only looks like the owner's is not the owner's", () => {
  for (const email of [
    "owner@example.co",
    "owner@example.com.evil.io",
    "xowner@example.com",
    "owner+x@example.com",
    "owner@example.com ",
  ]) {
    assert.equal(isOwner({ email, emailVerified: true }, owner.email), false);
  }
});

test("a sign-in is recent for 24 hours", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");

  assert.equal(isRecentSignIn(new Date("2026-12-07T00:00:01Z"), now), true);
  assert.equal(isRecentSignIn(new Date("2026-12-06T12:00:01Z"), now), true);
  assert.equal(isRecentSignIn(new Date("2026-12-06T12:00:00Z"), now), false);
  assert.equal(isRecentSignIn(new Date("2026-12-06T11:59:59Z"), now), false);
  assert.equal(isRecentSignIn(new Date("2025-12-07T12:00:00Z"), now), false);
  assert.equal(isRecentSignIn(new Date(NaN), now), false);
});
