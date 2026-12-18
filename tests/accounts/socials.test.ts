import assert from "node:assert/strict";
import { test } from "node:test";

import {
  handleIn,
  readSocials,
  socialLinks,
} from "../../lib/accounts/socials.ts";

test("a handle is taken as typed, without spaces or an @ before it", () => {
  assert.equal(handleIn("x", "  JayDee "), "JayDee");
  assert.equal(handleIn("youtube", "@JayDee"), "JayDee");
});

test("a pasted address gives its handle", () => {
  assert.equal(handleIn("x", "https://x.com/JayDee"), "JayDee");
  assert.equal(handleIn("x", "twitter.com/JayDee"), "JayDee");
  assert.equal(
    handleIn("instagram", "https://www.instagram.com/jaydee.plays/?hl=en"),
    "jaydee.plays",
  );
  assert.equal(handleIn("twitch", "twitch.tv/jaydee"), "jaydee");
  assert.equal(handleIn("youtube", "https://m.youtube.com/@JayDee"), "JayDee");
});

test("socials keep the filled fields and drop the empty ones", () => {
  assert.deepEqual(
    readSocials({
      x: "JayDee",
      instagram: " ",
      twitch: "jaydee",
      youtube: "@JayDee",
    }),
    { socials: { x: "JayDee", twitch: "jaydee", youtube: "JayDee" } },
  );
});

test("a handle a network does not allow is refused, naming the network", () => {
  const refused = (network: string, typed: string) => {
    const read = readSocials({ [network]: typed });
    assert.ok("problem" in read, `${network} took ${typed}`);
    return read.problem;
  };

  assert.match(refused("x", "a_handle_far_too_long"), /\bX\b/);
  assert.match(refused("instagram", "jay..dee"), /Instagram/);
  assert.match(refused("instagram", ".jaydee"), /Instagram/);
  assert.match(refused("twitch", "abc"), /Twitch/);
  assert.match(refused("twitch", "_jaydee"), /Twitch/);
  assert.match(refused("youtube", "youtube.com/channel/UC123"), /YouTube/);
  // A video's address, or an old one without the @, names no handle.
  assert.match(
    refused("youtube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    /YouTube/,
  );
  assert.match(refused("youtube", "youtube.com/JayDee"), /YouTube/);
  assert.match(refused("x", "x.com/JayDee/status/1"), /\bX\b/);
  assert.match(refused("x", "evil.com/JayDee"), /\bX\b/);
});

test("a field far too long is refused before any rule runs on it", () => {
  const started = performance.now();
  const read = readSocials({ x: `${"/".repeat(200_000)}a` });
  assert.ok("problem" in read);
  assert.ok(performance.now() - started < 50, "took too long");
});

test("anything but a set of known networks and words is refused", () => {
  for (const sent of [null, "JayDee", [], { x: 5 }, { facebook: "JayDee" }]) {
    assert.ok("problem" in readSocials(sent), JSON.stringify(sent));
  }
});

test("links lead to the networks only, in one order, with the handle shown", () => {
  assert.deepEqual(
    socialLinks({ youtube: "JayDee", x: "JayDee", twitch: "jaydee" }),
    [
      { id: "x", name: "X", href: "https://x.com/JayDee", shown: "JayDee" },
      {
        id: "twitch",
        name: "Twitch",
        href: "https://www.twitch.tv/jaydee",
        shown: "jaydee",
      },
      {
        id: "youtube",
        name: "YouTube",
        href: "https://www.youtube.com/@JayDee",
        shown: "@JayDee",
      },
    ],
  );
  // What was kept before a rule changed is not linked to.
  assert.deepEqual(socialLinks({ x: "not/a/handle" }), []);
});
