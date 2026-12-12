import assert from "node:assert/strict";
import { test } from "node:test";

import {
  HINT_COOKIE,
  PASSWORD_MIN,
  RESERVED,
  USERNAME,
  atPlaceholderDomain,
  isPlaceholderEmail,
  isRecentSignIn,
  maskEmail,
  mayAutoLink,
  passwordProblem,
  passwordsProblem,
  placeholderEmail,
  safeNext,
  serviceProblem,
  takeVia,
  usernameHeld,
  usernameHeldUntil,
  usernameProblem,
  withNext,
  withVia,
} from "./account-rules.ts";

test("a username is 3 to 20 characters", () => {
  assert.equal(usernameProblem(""), "3 to 20 characters.");
  assert.equal(usernameProblem("ab"), "3 to 20 characters.");
  assert.equal(usernameProblem("a".repeat(21)), "3 to 20 characters.");
  assert.equal(usernameProblem("abc"), undefined);
  assert.equal(usernameProblem("a".repeat(20)), undefined);
  assert.deepEqual([USERNAME.min, USERNAME.max], [3, 20]);
});

test("a username is letters, numbers, _ and - only", () => {
  for (const name of ["void walker", "void.walker", "voïd", " abc ", "a@b"]) {
    assert.equal(usernameProblem(name), "Letters, numbers, _ and - only.");
  }
  assert.equal(usernameProblem("Void_Walker-2"), undefined);
});

test("a reserved name is refused whatever its capitals", () => {
  assert.equal(usernameProblem("Admin"), "That name is reserved.");
  assert.equal(usernameProblem("sign-in"), "That name is reserved.");
  for (const name of RESERVED) {
    if (name.length < USERNAME.min) continue;
    assert.equal(usernameProblem(name), "That name is reserved.");
    assert.equal(usernameProblem(name.toUpperCase()), "That name is reserved.");
  }
  assert.equal(usernameProblem("administrators"), undefined);
});

test("the reserved names are the 34 of the design, in lower case", () => {
  assert.equal(RESERVED.length, 34);
  assert.equal(new Set(RESERVED).size, 34);
  for (const name of RESERVED) assert.equal(name, name.toLowerCase());
  for (const name of ["admin", "guidebellum", "me", "sign-up", "privacy"]) {
    assert.ok(RESERVED.includes(name), name);
  }
});

test("a password is at least 8 characters", () => {
  assert.equal(PASSWORD_MIN, 8);
  assert.equal(passwordProblem(""), "At least 8 characters.");
  assert.equal(passwordProblem("1234567"), "At least 8 characters.");
  assert.equal(passwordProblem("12345678"), undefined);
});

test("the two passwords have to match", () => {
  assert.equal(
    passwordsProblem("abcdefgh", "abcdefgH"),
    "The passwords don't match.",
  );
  assert.equal(passwordsProblem("abcdefgh", "abcdefgh"), undefined);
});

test("a short password is told so before the second one is compared", () => {
  assert.equal(passwordsProblem("abc", "abd"), "At least 8 characters.");
});

test("a return path that leaves the site becomes the home page", () => {
  for (const bad of [
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "evil.com",
    "",
    null,
    undefined,
    "/%2F%2Fevil.com",
    "/%5Cevil.com",
    "/\t/evil.com",
    "/%09/evil.com",
    "/\n/evil.com",
    " /board",
    "/%",
  ]) {
    assert.equal(safeNext(bad), "/", String(bad));
  }
});

test("a return path on the site is kept as it is", () => {
  for (const good of [
    "/",
    "/board?save=1",
    "/strategies/AbC123xYz0",
    "/strategies?board=air&sort=new",
    "/players/Void_Walker-2",
    "/board/2BwAYcFBghwBFIDhcRRoAIbAE4RwJAAMVCpTjgl1oOKCiLHcEEeEBDQ",
  ]) {
    assert.equal(safeNext(good), good);
  }
});

test("the hint cookie has the name the design gives it", () => {
  assert.equal(HINT_COOKIE, "gb_signed_in");
});

test("a Steam account gets an address no mail can reach", () => {
  const email = placeholderEmail("76561197960287930");
  assert.equal(email, "steam-76561197960287930@users.guidebellum.invalid");
  assert.equal(isPlaceholderEmail(email), true);
  assert.equal(isPlaceholderEmail(email.toUpperCase()), true);
});

test("a real address is not taken for a placeholder", () => {
  for (const email of [
    "someone@gmail.com",
    "steam-1@gmail.com",
    "steam-1@users.guidebellum.invalid.evil.com",
    "someone@users.guidebellum.invalid",
    "",
  ]) {
    assert.equal(isPlaceholderEmail(email), false, email);
  }
});

test("a masked email keeps its first letter and its domain", () => {
  assert.equal(maskEmail("voidwalker@gmail.com"), "v•••@gmail.com");
  assert.equal(maskEmail("k@proton.me"), "k•••@proton.me");
  assert.equal(maskEmail('"odd@name"@example.com'), '"•••@example.com');
});

test("a masked email of something that is no address shows nothing of it", () => {
  assert.equal(maskEmail("no-at-sign"), "•••");
  assert.equal(maskEmail("@gmail.com"), "•••");
  assert.equal(maskEmail(""), "•••");
});

test("a sign-in service links itself only to a confirmed email", () => {
  assert.equal(mayAutoLink({ emailVerified: false }), false);
  assert.equal(mayAutoLink({ emailVerified: true }), true);
});

test("a page's address carries the way back only when there is one", () => {
  assert.equal(withNext("/sign-up", "/"), "/sign-up");
  assert.equal(withNext("/sign-up", "/board"), "/sign-up?next=%2Fboard");
  assert.equal(
    withNext("/sign-in", "/board/1AACAKQA?save=1"),
    "/sign-in?next=%2Fboard%2F1AACAKQA%3Fsave%3D1",
  );
});

test("the way back survives being carried in an address", () => {
  for (const next of [
    "/board",
    "/board/1AACAKQA?save=1",
    "/units/vulcan#tech",
  ]) {
    const address = new URL(withNext("/sign-in", next), "https://example.com");
    assert.equal(safeNext(address.searchParams.get("next")), next);
  }
});

test("the service a sign-in came through is marked in the address", () => {
  assert.equal(withVia("/", "steam"), "/?via=steam");
  assert.equal(withVia("/board?save=1", "google"), "/board?save=1&via=google");
  assert.equal(
    withVia("/units/vulcan#tech", "discord"),
    "/units/vulcan?via=discord#tech",
  );
  assert.equal(
    withVia("/welcome?next=%2Fboard", "steam"),
    "/welcome?next=%2Fboard&via=steam",
  );
});

test("the mark comes out of an address and leaves the rest as written", () => {
  assert.deepEqual(takeVia("?via=steam"), { service: "steam", search: "" });
  assert.deepEqual(takeVia("?save=1&via=google"), {
    service: "google",
    search: "?save=1",
  });
  assert.deepEqual(takeVia("?via=discord&l=a%20b+c"), {
    service: "discord",
    search: "?l=a%20b+c",
  });
  assert.deepEqual(takeVia("?a=1&via=steam&b=2"), {
    service: "steam",
    search: "?a=1&b=2",
  });

  // A mark that names no service is taken out and counts for nothing.
  assert.deepEqual(takeVia("?via=email"), { service: undefined, search: "" });
  assert.deepEqual(takeVia("?via="), { service: undefined, search: "" });

  // Nothing of the sort.
  assert.deepEqual(takeVia(""), { service: undefined, search: "" });
  assert.deepEqual(takeVia("?saved_via=steam"), {
    service: undefined,
    search: "?saved_via=steam",
  });
});

test("a marked address gives back the path it was made from", () => {
  for (const path of ["/", "/board?save=1", "/board/1AACAKQA?l=x%2By"]) {
    const marked = withVia(path, "discord");
    const queryAt = marked.indexOf("?");
    const { service, search } = takeVia(marked.slice(queryAt));
    assert.equal(service, "discord");
    assert.equal(marked.slice(0, queryAt) + search, path);
  }
});

test("a trip to a service that failed is explained, one backed out of is not", () => {
  assert.equal(serviceProblem("access_denied", "google"), undefined);
  assert.equal(serviceProblem("steam_cancelled", null), undefined);

  // The player is told how to get in, and where to connect afterwards.
  const taken = serviceProblem("account_not_linked", "google");
  assert.match(taken!, /already uses that email/);
  assert.match(taken!, /password, or reset it/);
  assert.match(taken!, /connect Google on the Account page/);

  assert.match(serviceProblem("steam_unreachable", null)!, /Steam did not/);
  assert.match(serviceProblem("steam_failed", null)!, /with Steam/);
  assert.match(serviceProblem("steam_taken", undefined)!, /That Steam account/);
  assert.match(
    serviceProblem("email_not_confirmed_there", "discord")!,
    /at Discord is not confirmed/,
  );

  // A code nobody planned for still names no service it does not know.
  assert.match(serviceProblem("state_mismatch", "<b>")!, /with that service/);
});

test("a sign-in counts as recent for a day", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  const hours = (count: number) => new Date(now - count * 60 * 60 * 1000);

  assert.equal(isRecentSignIn(hours(0), now), true);
  assert.equal(isRecentSignIn(hours(23.9), now), true);
  assert.equal(isRecentSignIn(hours(24), now), false);
  assert.equal(isRecentSignIn(hours(24 * 6), now), false);
  // As the sign-in library hands it over in some places.
  assert.equal(isRecentSignIn(hours(25).toISOString(), now), false);
  assert.match(serviceProblem("not_recent", null)!, /sign in again first/);
});

test("the addresses kept for Steam accounts are told apart from real ones", () => {
  const kept = placeholderEmail("76561198000000001");

  assert.equal(atPlaceholderDomain(kept), true);
  assert.equal(atPlaceholderDomain(` ${kept.toUpperCase()} `), true);
  // Whatever stands before the "@": the whole domain is kept.
  assert.equal(atPlaceholderDomain("anyone@users.guidebellum.invalid"), true);

  assert.equal(atPlaceholderDomain("player@example.com"), false);
  assert.equal(
    atPlaceholderDomain("users.guidebellum.invalid@example.com"),
    false,
  );
  assert.equal(atPlaceholderDomain(""), false);
});

test("a username stays for 15 days from when it was picked", () => {
  const now = Date.UTC(2026, 11, 20);
  const day = 24 * 60 * 60 * 1000;
  const daysAgo = (days: number) => new Date(now - days * day);

  assert.deepEqual(
    usernameHeldUntil(daysAgo(0), now),
    new Date(now + 15 * day),
  );
  assert.deepEqual(
    usernameHeldUntil(daysAgo(14.5), now),
    new Date(now + day / 2),
  );
  assert.equal(usernameHeldUntil(daysAgo(15), now), undefined);
  assert.equal(usernameHeldUntil(daysAgo(40), now), undefined);
  // The moment may come as the text a database or a page hands over.
  assert.deepEqual(
    usernameHeldUntil(daysAgo(1).toISOString(), now),
    new Date(now + 14 * day),
  );
});

test("a held username says how many days are left, a part of a day as one", () => {
  const now = Date.UTC(2026, 11, 20);
  const day = 24 * 60 * 60 * 1000;
  const said = (days: number) => usernameHeld(new Date(now + days * day), now);

  assert.equal(said(15), "You can change your username in 15 days.");
  assert.equal(said(11.2), "You can change your username in 12 days.");
  assert.equal(said(1), "You can change your username in 1 day.");
  assert.equal(said(0.01), "You can change your username in 1 day.");
});
