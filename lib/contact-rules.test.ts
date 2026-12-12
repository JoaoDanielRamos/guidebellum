import assert from "node:assert/strict";
import { test } from "node:test";

import {
  HOURLY_CAP,
  MESSAGE_MAX,
  TOO_MANY_MESSAGES,
  checkMessage,
  isTopic,
  looksLikeEmail,
} from "./contact-rules.ts";

const typed = { needsEmail: true };
const known = { needsEmail: false };

test("the limits are the ones the design names", () => {
  assert.equal(MESSAGE_MAX, 2000);
  assert.equal(HOURLY_CAP, 3);
  assert.equal(
    TOO_MANY_MESSAGES,
    "You've sent 3 messages in the last hour. Try again later.",
  );
});

test("a message is about the badge or about something else", () => {
  assert.equal(isTopic("verified"), true);
  assert.equal(isTopic("other"), true);
  for (const value of ["", "Verified", "praise", null, undefined, 1, {}]) {
    assert.equal(isTopic(value), false);
  }
});

test("a message is trimmed, and keeps its line breaks", () => {
  assert.deepEqual(checkMessage({ body: "  Hello.\r\n\r\nBye. \n" }, known), {
    ok: true,
    body: "Hello.\n\nBye.",
    email: undefined,
  });
});

test("a message is 1 to 2,000 characters, counted as the database counts", () => {
  const empty = {
    ok: false,
    field: "body",
    message: "Write your message first.",
  };
  const long = { ok: false, field: "body", message: "Up to 2,000 characters." };

  for (const body of ["", "   ", "\n\t\n", "‮"]) {
    assert.deepEqual(checkMessage({ body }, known), empty);
  }
  assert.equal(checkMessage({ body: "a" }, known).ok, true);
  assert.equal(checkMessage({ body: "a".repeat(2000) }, known).ok, true);
  assert.equal(checkMessage({ body: "😀".repeat(2000) }, known).ok, true);
  assert.deepEqual(checkMessage({ body: "a".repeat(2001) }, known), long);
});

test("what is no text at all is refused, never thrown on", () => {
  for (const input of [null, undefined, {}, { body: 5 }, { body: ["a"] }]) {
    assert.equal(checkMessage(input as never, known).ok, false);
  }
  assert.equal(checkMessage({ body: "Hi", email: 5 }, typed).ok, false);
});

test("an address is asked for only where one has to be typed", () => {
  assert.deepEqual(checkMessage({ body: "Hi", email: "nonsense" }, known), {
    ok: true,
    body: "Hi",
    email: undefined,
  });
  assert.deepEqual(
    checkMessage({ body: "Hi", email: "  You@Example.com " }, typed),
    { ok: true, body: "Hi", email: "You@Example.com" },
  );
  assert.deepEqual(checkMessage({ body: "Hi" }, typed), {
    ok: false,
    field: "email",
    message: "That is not an email address.",
  });
});

test("an address has a name, an at sign and a domain with a dot", () => {
  for (const email of ["you@example.com", "a.b+c@mail.example.co.uk"]) {
    assert.equal(looksLikeEmail(email), true);
  }
  for (const email of [
    "",
    "you",
    "you@",
    "@example.com",
    "you@example",
    "you @example.com",
    "you@exa mple.com",
    "you@@example.com",
    "you@example.com\nbcc: other@example.com",
    `${"a".repeat(250)}@example.com`,
    "steam-1@users.guidebellum.invalid",
  ]) {
    assert.equal(looksLikeEmail(email), false, email);
  }
});
