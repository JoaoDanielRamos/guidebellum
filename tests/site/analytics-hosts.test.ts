import assert from "node:assert/strict";
import { test } from "node:test";

import { analyticsHost, POSTHOG } from "../../lib/site/analytics-hosts.ts";

test("the browser sends through the site's own address", () => {
  assert.equal(analyticsHost({ development: false }), "/relay");
});

test("while the site is worked on it goes to PostHog itself", () => {
  assert.equal(analyticsHost({ development: true }), POSTHOG.events);
  assert.match(POSTHOG.events, /^https:\/\/[a-z.-]+\.posthog\.com$/);
  assert.match(POSTHOG.files, /^https:\/\/[a-z.-]+\.posthog\.com$/);
});
