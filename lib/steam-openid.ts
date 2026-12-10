/**
 * Steam signs a player in with OpenID 2.0: the site sends them to Steam, Steam
 * sends them back with a signed note saying which account they are, and the
 * site asks Steam whether the note is its own. Steam gives no name, no email
 * and no key to register, only the account's number.
 *
 * These are the checks on that trip, kept apart from the requests so they can
 * be tested against recorded examples. A return counts for nothing until
 * Steam has also answered yes to `verificationBody`.
 */

export const STEAM_LOGIN = "https://steamcommunity.com/openid/login";

const OPENID = "http://specs.openid.net/auth/2.0";

/** Asks Steam for whichever account the player is signed in to there. */
const ANY_ACCOUNT = `${OPENID}/identifier_select`;

const CALLBACK = "/api/auth/steam/callback";

/** How Steam names an account: this address, ending in its 17-digit number. */
const PLAYER = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/;

/** A nonce opens with the moment Steam made it, in UTC. */
const NONCE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/;
const NONCE_MAX = 255;

/**
 * Steam's signature covers only the fields it lists. Everything the site
 * reads has to be on that list, or it could be swapped on the way back.
 */
const MUST_BE_SIGNED = [
  "op_endpoint",
  "claimed_id",
  "identity",
  "return_to",
  "response_nonce",
  "assoc_handle",
] as const;

/**
 * The fields of a return, by the names Steam gives them. Steam is asked
 * about these and no others. A field under a name that only looks like one
 * of them could be read one way here and another way there, and the answer
 * would then be about something the site never read.
 */
const FIELDS = [
  "ns",
  "mode",
  "op_endpoint",
  "claimed_id",
  "identity",
  "return_to",
  "response_nonce",
  "assoc_handle",
  "signed",
  "sig",
] as const;

/** Where Steam sends the player back to, carrying the state it left with. */
function callbackAddress(origin: string, state: string): string {
  const address = new URL(CALLBACK, new URL(origin).origin);
  address.searchParams.set("state", state);
  return address.href;
}

/** The address on Steam that asks the player to sign in for this site. */
export function steamSignInUrl(origin: string, state: string): string {
  const url = new URL(STEAM_LOGIN);
  url.search = new URLSearchParams({
    "openid.ns": OPENID,
    "openid.mode": "checkid_setup",
    "openid.return_to": callbackAddress(origin, state),
    "openid.realm": new URL(origin).origin,
    "openid.identity": ANY_ACCOUNT,
    "openid.claimed_id": ANY_ACCOUNT,
  }).toString();
  return url.href;
}

type Checked =
  { ok: true; steamId: string; nonce: string } | { ok: false; reason: string };

function refused(reason: string): Checked {
  return { ok: false, reason };
}

/**
 * Reads what the callback was asked with: `state` and Steam's `openid.*`
 * fields. It says whether the return is a yes from Steam for this site and
 * for this very trip, and which account it names. The reason for a refusal
 * names fields, never what was in them.
 */
export function checkReturn(params: URLSearchParams, origin: string): Checked {
  const fields = new Map<string, string>();
  for (const [name, value] of params) {
    if (name !== "state" && !name.startsWith("openid.")) continue;
    // Two values for one field leave it open which one Steam signed.
    if (fields.has(name)) return refused(`${name} was sent twice`);
    fields.set(name, value);
  }
  const field = (name: string) => fields.get(`openid.${name}`) ?? "";

  if (field("ns") !== OPENID) return refused("not an OpenID 2.0 reply");
  if (field("mode") === "cancel") return refused("the player said no on Steam");
  if (field("mode") !== "id_res") return refused("not a reply to a sign-in");
  if (field("op_endpoint") !== STEAM_LOGIN) return refused("not from Steam");

  const state = fields.get("state");
  if (!state) return refused("state is missing");
  if (
    !URL.canParse(field("return_to")) ||
    new URL(field("return_to")).href !== callbackAddress(origin, state)
  ) {
    return refused("return_to is not this callback");
  }

  const player = PLAYER.exec(field("claimed_id"));
  if (!player) return refused("claimed_id is not a Steam account");
  if (field("identity") !== field("claimed_id")) {
    return refused("identity and claimed_id differ");
  }

  const nonce = field("response_nonce");
  if (!NONCE.test(nonce) || nonce.length > NONCE_MAX) {
    return refused("response_nonce is not a nonce");
  }

  if (!field("sig")) return refused("sig is missing");
  const signed = field("signed").split(",");
  for (const name of MUST_BE_SIGNED) {
    if (!signed.includes(name)) return refused(`${name} is not signed`);
  }
  // A signed field the site does not send back could not be answered for.
  if (
    new Set(signed).size !== signed.length ||
    signed.some((name) => !FIELDS.some((known) => known === name))
  ) {
    return refused("signed lists a field twice, or one Steam does not use");
  }
  for (const name of signed) {
    if (!fields.has(`openid.${name}`)) return refused(`${name} is missing`);
  }

  return { ok: true, steamId: player[1], nonce };
}

/**
 * What to post to `STEAM_LOGIN` to ask whether Steam wrote this return: the
 * fields the site read, under their exact names and as they were sent, with
 * the mode changed to the question. Anything else that came along is left
 * out, and so is a field that was sent twice.
 */
export function verificationBody(params: URLSearchParams): URLSearchParams {
  const body = new URLSearchParams();
  for (const name of FIELDS) {
    const values = params.getAll(`openid.${name}`);
    if (name !== "mode" && values.length === 1) {
      body.set(`openid.${name}`, values[0]);
    }
  }
  body.set("openid.mode", "check_authentication");
  return body;
}

/** Whether Steam's answer to that question is a plain yes. */
export function isValidReply(text: string): boolean {
  const answers = text
    .split(/\r?\n/)
    .filter((line) => line.startsWith("is_valid:"));
  return answers.length === 1 && answers[0] === "is_valid:true";
}
