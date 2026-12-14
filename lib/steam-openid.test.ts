import assert from "node:assert/strict";
import { test } from "node:test";

import {
  STEAM_LOGIN,
  checkReturn,
  isValidReply,
  steamSignInUrl,
  verificationBody,
} from "./steam-openid.ts";

const SITE = "http://localhost:3000";
const PLAYER = "https://steamcommunity.com/openid/id/76561197960287930";

/**
 * What the callback is asked with after a player says yes on Steam. Written by
 * hand with Steam's field names, so its signature is not a real one.
 */
function good(): URLSearchParams {
  return new URLSearchParams({
    state: "s1",
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "id_res",
    "openid.op_endpoint": "https://steamcommunity.com/openid/login",
    "openid.claimed_id": PLAYER,
    "openid.identity": PLAYER,
    "openid.return_to": `${SITE}/api/auth/steam/callback?state=s1`,
    "openid.response_nonce": "2026-12-09T05:12:33Zm0kC7r1T8q0w9XeY2a5bLhQ=",
    "openid.assoc_handle": "1234567890",
    "openid.signed":
      "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
    "openid.sig": "W0u5DRbtHE1GG0ZKXjerUZDUGmc=",
  });
}

function changed(field: string, value: string | null): URLSearchParams {
  const params = good();
  if (value === null) params.delete(field);
  else params.set(field, value);
  return params;
}

test("the way to Steam asks for any Steam account and names our callback", () => {
  const url = new URL(steamSignInUrl(SITE, "s1"));
  const sent = url.searchParams;

  assert.equal(url.origin + url.pathname, STEAM_LOGIN);
  assert.equal(sent.get("openid.mode"), "checkid_setup");
  assert.equal(sent.get("openid.ns"), "http://specs.openid.net/auth/2.0");
  assert.equal(
    sent.get("openid.return_to"),
    "http://localhost:3000/api/auth/steam/callback?state=s1",
  );
  assert.equal(sent.get("openid.realm"), "http://localhost:3000");
  assert.equal(
    sent.get("openid.identity"),
    "http://specs.openid.net/auth/2.0/identifier_select",
  );
  assert.equal(
    sent.get("openid.claimed_id"),
    "http://specs.openid.net/auth/2.0/identifier_select",
  );
});

test("the state survives the trip whatever it is made of", () => {
  const state = "a b&c=d/é";
  const url = new URL(steamSignInUrl(`${SITE}/`, state));
  const back = new URL(url.searchParams.get("openid.return_to")!);

  assert.equal(back.origin + back.pathname, `${SITE}/api/auth/steam/callback`);
  assert.equal(back.searchParams.get("state"), state);
  assert.equal(url.searchParams.get("openid.realm"), SITE);
});

test("a good return gives the player's Steam id and the nonce", () => {
  assert.deepEqual(checkReturn(good(), SITE), {
    ok: true,
    steamId: "76561197960287930",
    nonce: "2026-12-09T05:12:33Zm0kC7r1T8q0w9XeY2a5bLhQ=",
  });
});

test("a return that is not ours, not Steam's or not a yes is refused", () => {
  for (const [field, value] of [
    [
      "openid.return_to",
      "https://evil.example/api/auth/steam/callback?state=s1",
    ],
    ["openid.op_endpoint", "https://evil.example/openid/login"],
    ["openid.claimed_id", "https://steamcommunity.com/openid/id/123"],
    ["openid.mode", "cancel"],
  ] as const) {
    const result = checkReturn(changed(field, value), SITE);
    assert.equal(result.ok, false, field);
  }
});

test("the callback must be the very address Steam was given", () => {
  for (const address of [
    `${SITE}/api/auth/steam/callback`,
    `${SITE}/api/auth/steam/callback?state=s2`,
    `${SITE}/api/auth/steam/callback/extra?state=s1`,
    `${SITE}/api/auth/callback/steam?state=s1`,
    `https://localhost:3000/api/auth/steam/callback?state=s1`,
    `${SITE}.evil.example/api/auth/steam/callback?state=s1`,
    "not an address",
  ]) {
    const result = checkReturn(changed("openid.return_to", address), SITE);
    assert.equal(result.ok, false, address);
  }

  // The state the callback is asked with is the one Steam was sent off with.
  assert.equal(checkReturn(changed("state", "s2"), SITE).ok, false);
  assert.equal(checkReturn(changed("state", null), SITE).ok, false);
});

test("the player is one Steam account, named the same way twice", () => {
  for (const id of [
    "https://steamcommunity.com/openid/id/765611979602879300",
    "https://steamcommunity.com/openid/id/7656119796028793x",
    "https://steamcommunity.com/openid/id/76561197960287930/",
    "https://steamcommunity.com/openid/id/76561197960287930?x=1",
    "http://steamcommunity.com/openid/id/76561197960287930",
    "https://steamcommunity.com.evil.example/openid/id/76561197960287930",
    "https://evil.example/https://steamcommunity.com/openid/id/76561197960287930",
  ]) {
    const both = changed("openid.claimed_id", id);
    both.set("openid.identity", id);
    assert.equal(checkReturn(both, SITE).ok, false, id);
  }

  const other = "https://steamcommunity.com/openid/id/76561197960287931";
  assert.equal(checkReturn(changed("openid.identity", other), SITE).ok, false);
  assert.equal(checkReturn(changed("openid.identity", null), SITE).ok, false);
});

test("Steam must have signed every field the site reads", () => {
  for (const field of [
    "op_endpoint",
    "claimed_id",
    "identity",
    "return_to",
    "response_nonce",
    "assoc_handle",
  ]) {
    const signed = good()
      .get("openid.signed")!
      .split(",")
      .filter((name) => name !== field)
      .join(",");
    const result = checkReturn(changed("openid.signed", signed), SITE);
    assert.equal(result.ok, false, field);
  }

  assert.equal(checkReturn(changed("openid.signed", null), SITE).ok, false);
  assert.equal(checkReturn(changed("openid.sig", null), SITE).ok, false);
  assert.equal(checkReturn(changed("openid.sig", ""), SITE).ok, false);
});

test("a return without a proper nonce or namespace is refused", () => {
  for (const nonce of [
    null,
    "",
    "abc",
    "2026-12-09 05:12:33",
    "x".repeat(300),
  ]) {
    const result = checkReturn(changed("openid.response_nonce", nonce), SITE);
    assert.equal(result.ok, false, String(nonce));
  }

  assert.equal(checkReturn(changed("openid.ns", null), SITE).ok, false);
  assert.equal(
    checkReturn(changed("openid.ns", "http://openid.net/signon/1.1"), SITE).ok,
    false,
  );
});

test("a field sent twice is refused", () => {
  for (const field of ["openid.claimed_id", "openid.return_to", "state"]) {
    const twice = good();
    twice.append(field, twice.get(field)!);
    assert.equal(checkReturn(twice, SITE).ok, false, field);
  }
});

test("a refusal says why", () => {
  const result = checkReturn(changed("openid.mode", "cancel"), SITE);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /\S/);
});

test("Steam is asked about every field it sent, and nothing else", () => {
  const sent = good();
  const body = verificationBody(sent);

  assert.equal(body.get("openid.mode"), "check_authentication");
  assert.equal(body.get("openid.sig"), sent.get("openid.sig"));
  assert.equal(body.has("state"), false);

  for (const [name, value] of sent) {
    if (!name.startsWith("openid.") || name === "openid.mode") continue;
    assert.deepEqual(body.getAll(name), [value], name);
  }
  assert.equal([...body.keys()].length, [...sent.keys()].length - 1);

  // Asking does not change what was received.
  assert.equal(sent.get("openid.mode"), "id_res");
});

test("Steam is not asked about a field under a name that is not its own", () => {
  const other = "https://steamcommunity.com/openid/id/76561190000000002";

  for (const name of [
    "openid.claimed_id[]",
    "openid.claimed_id ",
    "openid.Claimed_id",
    "openid.claimed.id",
    "openid.ns.ext",
  ]) {
    const sent = good();
    sent.append(name, other);

    // The site reads the field Steam names, and asks about that one alone.
    const result = checkReturn(sent, SITE);
    assert.equal(result.ok && PLAYER.endsWith(result.steamId), true, name);

    const body = verificationBody(sent);
    assert.equal(body.has(name), false, name);
    assert.equal(body.get("openid.claimed_id"), PLAYER, name);
    assert.equal([...body.keys()].length, 10, name);
  }
});

test("Steam is not asked about a field that was sent twice", () => {
  const twice = good();
  twice.append(
    "openid.claimed_id",
    "https://steamcommunity.com/openid/id/76561190000000002",
  );

  assert.equal(verificationBody(twice).has("openid.claimed_id"), false);
});

test("the signed list names Steam's own fields, each once", () => {
  const signed = good().get("openid.signed")!;

  for (const list of [
    `${signed},claimed_id`,
    `${signed},claimed_id[]`,
    `${signed},`,
    `${signed},extra`,
  ]) {
    const sent = changed("openid.signed", list);
    // Even when a field by that name came along.
    sent.set("openid.extra", "x");
    sent.set("openid.claimed_id[]", PLAYER);
    assert.equal(checkReturn(sent, SITE).ok, false, list);
  }
});

test("only Steam's plain yes counts", () => {
  assert.equal(
    isValidReply("ns:http://specs.openid.net/auth/2.0\nis_valid:true\n"),
    true,
  );
  assert.equal(
    isValidReply("ns:http://specs.openid.net/auth/2.0\r\nis_valid:true\r\n"),
    true,
  );
  assert.equal(
    isValidReply("ns:http://specs.openid.net/auth/2.0\nis_valid:false\n"),
    false,
  );
  assert.equal(isValidReply(""), false);

  for (const reply of [
    "is_valid:true1\n",
    "is_valid:TRUE\n",
    "is_valid: true\n",
    "not_is_valid:true\n",
    "ns:is_valid:true\n",
    "is_valid:false\nis_valid:true\n",
    "is_valid:true\nis_valid:false\n",
    "<html>is_valid:true</html>",
  ]) {
    assert.equal(isValidReply(reply), false, reply);
  }
});
