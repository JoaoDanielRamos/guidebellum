import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dayOf, timeAgo } from "../../lib/site/dates.ts";

const NOW = new Date("2026-12-10T12:00:00Z");
const before = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("how long ago a moment was", () => {
  it("is just now under a minute", () => {
    assert.equal(timeAgo(before(0), NOW), "just now");
    assert.equal(timeAgo(before(59), NOW), "just now");
  });

  it("is just now for a clock that runs behind", () => {
    assert.equal(timeAgo(before(-90), NOW), "just now");
  });

  it("counts whole minutes, hours and days", () => {
    assert.equal(timeAgo(before(MINUTE), NOW), "1 minute ago");
    assert.equal(timeAgo(before(59 * MINUTE + 59), NOW), "59 minutes ago");
    assert.equal(timeAgo(before(HOUR), NOW), "1 hour ago");
    assert.equal(timeAgo(before(3 * HOUR + 1), NOW), "3 hours ago");
    assert.equal(timeAgo(before(DAY - 1), NOW), "23 hours ago");
    assert.equal(timeAgo(before(DAY), NOW), "1 day ago");
    assert.equal(timeAgo(before(2 * DAY + HOUR), NOW), "2 days ago");
    assert.equal(timeAgo(before(7 * DAY - 1), NOW), "6 days ago");
  });

  it("goes on to weeks, months and years", () => {
    assert.equal(timeAgo(before(7 * DAY), NOW), "1 week ago");
    assert.equal(timeAgo(before(15 * DAY), NOW), "2 weeks ago");
    assert.equal(timeAgo(before(29 * DAY), NOW), "4 weeks ago");
    assert.equal(timeAgo(before(30 * DAY), NOW), "1 month ago");
    assert.equal(timeAgo(before(364 * DAY), NOW), "12 months ago");
    assert.equal(timeAgo(before(365 * DAY), NOW), "1 year ago");
    assert.equal(timeAgo(before(800 * DAY), NOW), "2 years ago");
  });
});

describe("the day of a moment", () => {
  it("is the same day wherever it is read", () => {
    assert.equal(dayOf(new Date("2026-12-08T23:30:00Z")), "Dec 8, 2026");
    assert.equal(dayOf(new Date("2026-12-08T00:10:00Z")), "Dec 8, 2026");
  });
});
