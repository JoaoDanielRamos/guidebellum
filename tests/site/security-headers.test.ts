import assert from "node:assert/strict";
import { test } from "node:test";

import { POSTHOG } from "../../lib/site/analytics-hosts.ts";
import { securityHeaders } from "../../lib/site/security-headers.ts";

const value = (headers: { key: string; value: string }[], name: string) =>
  headers.find(({ key }) => key.toLowerCase() === name.toLowerCase())?.value;

/** A policy as its directives, each with the sources it names. */
const policy = (headers: { key: string; value: string }[]) =>
  new Map(
    (value(headers, "Content-Security-Policy") ?? "")
      .split(";")
      .map((directive) => directive.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  );

const live = securityHeaders();

test("forbids framing the site", () => {
  assert.deepEqual(policy(live).get("frame-ancestors"), ["'none'"]);
  assert.equal(value(live, "X-Frame-Options"), "DENY");
});

test("takes scripts, styles, pictures and fonts from the site alone", () => {
  const read = policy(live);

  assert.deepEqual(read.get("default-src"), ["'self'"]);
  assert.deepEqual(read.get("script-src"), ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(read.get("style-src"), ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(read.get("img-src"), ["'self'", "blob:", "data:"]);
  assert.deepEqual(read.get("font-src"), ["'self'"]);
  assert.deepEqual(read.get("connect-src"), ["'self'"]);
  assert.deepEqual(read.get("object-src"), ["'none'"]);
  assert.deepEqual(read.get("base-uri"), ["'self'"]);
  assert.deepEqual(read.get("form-action"), ["'self'"]);

  // No other site is named anywhere, and nothing may be run from text.
  const sources = [...read.values()].flat();
  assert.deepEqual(
    sources.filter((source) => /^(https?|wss?):|\*/.test(source)),
    [],
  );
  assert.equal(sources.includes("'unsafe-eval'"), false);
});

test("lets the framework's own tools run while the site is worked on", () => {
  const read = policy(securityHeaders({ development: true }));

  assert.equal(read.get("script-src")?.includes("'unsafe-eval'"), true);
  assert.deepEqual(read.get("frame-ancestors"), ["'none'"]);
});

test("lets analytics reach PostHog itself while the site is worked on", () => {
  const read = policy(securityHeaders({ development: true }));

  assert.equal(read.get("script-src")?.includes(POSTHOG.files), true);
  assert.deepEqual(read.get("connect-src"), [
    "'self'",
    POSTHOG.events,
    POSTHOG.files,
  ]);

  // Everywhere else it goes through the site's own address.
  for (const headers of [live, securityHeaders({ preview: true })]) {
    assert.equal(
      value(headers, "Content-Security-Policy")?.includes("posthog"),
      false,
    );
  }
});

test("lets the host's toolbar in on a test copy and nowhere else", () => {
  const read = policy(securityHeaders({ preview: true }));

  for (const name of ["script-src", "connect-src", "frame-src", "img-src"]) {
    assert.equal(read.get(name)?.includes("https://vercel.live"), true, name);
  }
  assert.equal(read.get("script-src")?.includes("'unsafe-eval'"), false);
  assert.deepEqual(read.get("frame-ancestors"), ["'none'"]);
  assert.equal(
    value(live, "Content-Security-Policy")?.includes("vercel"),
    false,
  );
});

test("stops type sniffing and trims the referrer", () => {
  assert.equal(value(live, "X-Content-Type-Options"), "nosniff");
  assert.equal(
    value(live, "Referrer-Policy"),
    "strict-origin-when-cross-origin",
  );
});

test("turns off what the site never asks for", () => {
  assert.equal(
    value(live, "Permissions-Policy"),
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
});

test("names each header once", () => {
  for (const headers of [live, securityHeaders({ preview: true })]) {
    const names = headers.map(({ key }) => key.toLowerCase());

    assert.equal(names.length, 5);
    assert.equal(new Set(names).size, names.length);
  }
});
