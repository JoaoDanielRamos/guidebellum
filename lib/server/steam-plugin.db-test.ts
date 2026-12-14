import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, beforeEach, describe, it } from "node:test";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins/username";
import { eq } from "drizzle-orm";

import { STEAM_LOGIN } from "../steam-openid.ts";
import * as schema from "./db/schema.ts";
import { testDb } from "./db/test-db.ts";
import { steam } from "./steam-plugin.ts";

const { accounts, sessions, users, verifications } = schema;

const SITE = "http://localhost:3000";
const YES = "ns:http://specs.openid.net/auth/2.0\nis_valid:true\n";
const NO = "ns:http://specs.openid.net/auth/2.0\nis_valid:false\n";
const GABE = "76561197960287930";
const OTHER = "76561197960287931";

const test = testDb();

/** The cookies one browser holds, kept as a browser would keep them. */
type Jar = Map<string, string>;

describe(
  "signing in with Steam",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset, close } = test!;

    /** What Steam answers when asked, and what it was asked. */
    let answer = YES;
    let asked: URLSearchParams[] = [];
    let clock = Date.parse("2026-12-10T12:00:00Z");

    const auth = betterAuth({
      baseURL: SITE,
      secret: "a secret only these tests sign with, long enough",
      database: drizzleAdapter(db, {
        provider: "pg",
        usePlural: true,
        schema,
        transaction: true,
      }),
      emailAndPassword: { enabled: true },
      rateLimit: { enabled: false },
      plugins: [
        username(),
        steam({
          ask: async (body) => {
            asked.push(body);
            if (answer === "down") throw new Error("Steam is down");
            return answer;
          },
          now: () => clock,
        }),
      ],
    });

    after(close);

    beforeEach(async () => {
      await reset();
      answer = YES;
      asked = [];
      clock = Date.parse("2026-12-10T12:00:00Z");
    });

    async function get(path: string, jar: Jar) {
      const reply = await auth.handler(
        new Request(SITE + path, {
          headers: {
            cookie: [...jar]
              .map(([name, value]) => `${name}=${value}`)
              .join("; "),
          },
        }),
      );

      for (const line of reply.headers.getSetCookie()) {
        const pair = line.split(";")[0];
        const name = pair.slice(0, pair.indexOf("="));
        const value = pair.slice(pair.indexOf("=") + 1);
        if (value === "" || /max-age=0/i.test(line)) jar.delete(name);
        else jar.set(name, value);
      }

      return reply;
    }

    /** Where a reply sends the browser, as a path on the site. */
    function sentTo(reply: Response): string {
      assert.equal(reply.status, 302);
      const to = new URL(reply.headers.get("location")!, SITE);
      assert.equal(to.origin, SITE);
      return to.pathname + to.search;
    }

    /** Sets off for Steam and gives the address Steam is to come back to. */
    async function leave(jar: Jar, query = "?next=%2Fboard"): Promise<URL> {
      const reply = await get(`/api/auth/steam/sign-in${query}`, jar);
      assert.equal(reply.status, 302);

      const toSteam = new URL(reply.headers.get("location")!);
      assert.equal(toSteam.origin + toSteam.pathname, STEAM_LOGIN);
      return new URL(toSteam.searchParams.get("openid.return_to")!);
    }

    /** The callback as Steam would ask for it after a yes. */
    function comeBack(
      back: URL,
      steamId: string,
      more: Record<string, string> = {},
    ): string {
      const id = `https://steamcommunity.com/openid/id/${steamId}`;
      const moment = new Date(clock).toISOString().slice(0, 19);
      const url = new URL(back);

      for (const [name, value] of Object.entries({
        "openid.ns": "http://specs.openid.net/auth/2.0",
        "openid.mode": "id_res",
        "openid.op_endpoint": STEAM_LOGIN,
        "openid.claimed_id": id,
        "openid.identity": id,
        "openid.return_to": back.href,
        "openid.response_nonce": `${moment}Z${randomUUID()}`,
        "openid.assoc_handle": "1234567890",
        "openid.signed":
          "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
        "openid.sig": "c2lnbmF0dXJl",
        ...more,
      })) {
        url.searchParams.set(name, value);
      }

      return url.pathname + url.search;
    }

    async function whoIs(jar: Jar) {
      const found = await auth.api.getSession({
        headers: new Headers({
          cookie: [...jar]
            .map(([name, value]) => `${name}=${value}`)
            .join("; "),
        }),
      });
      return found?.user;
    }

    /**
     * A player who signed up with an email, and their browser. Their email
     * is confirmed unless said otherwise.
     */
    async function emailPlayer(
      name: string,
      confirmed = true,
    ): Promise<{ id: string; jar: Jar }> {
      const { headers, response } = await auth.api.signUpEmail({
        body: {
          name,
          email: `${name.toLowerCase()}@example.test`,
          password: "a password for the tests",
          username: name,
        },
        returnHeaders: true,
      });

      const jar: Jar = new Map();
      for (const line of headers.getSetCookie()) {
        const pair = line.split(";")[0];
        jar.set(
          pair.slice(0, pair.indexOf("=")),
          pair.slice(pair.indexOf("=") + 1),
        );
      }
      if (confirmed) {
        await db
          .update(users)
          .set({ emailVerified: true })
          .where(eq(users.id, response.user.id));
      }
      return { id: response.user.id, jar };
    }

    it("makes an account for a Steam player seen for the first time", async () => {
      const jar: Jar = new Map();
      const back = await leave(jar);
      const reply = await get(comeBack(back, GABE), jar);

      // No username yet, so the next stop is where one is picked.
      assert.equal(sentTo(reply), "/welcome?next=%2Fboard&via=steam");

      const [user] = await db.select().from(users);
      assert.equal(user.email, `steam-${GABE}@users.guidebellum.invalid`);
      assert.equal(user.emailVerified, true);
      assert.equal(user.username, null);
      assert.equal(user.image, null);

      const [account] = await db.select().from(accounts);
      assert.deepEqual(
        [account.providerId, account.accountId, account.userId],
        ["steam", GABE, user.id],
      );
      assert.equal(account.accessToken, null);

      assert.equal((await whoIs(jar))?.id, user.id);
      assert.equal(asked.length, 1);
      assert.equal(asked[0].get("openid.mode"), "check_authentication");
      assert.equal(asked[0].has("state"), false);
    });

    it("signs the same player in again, and on to where they were going", async () => {
      const first: Jar = new Map();
      await get(comeBack(await leave(first), GABE), first);
      const [user] = await db.select().from(users);
      await db
        .update(users)
        .set({ username: "gaben", displayUsername: "Gaben", name: "Gaben" })
        .where(eq(users.id, user.id));

      const second: Jar = new Map();
      const reply = await get(comeBack(await leave(second), GABE), second);

      assert.equal(sentTo(reply), "/board?via=steam");
      assert.equal((await db.select().from(users)).length, 1);
      assert.equal((await db.select().from(accounts)).length, 1);
      assert.equal((await whoIs(second))?.id, user.id);
    });

    it("goes home when the way back is not on the site", async () => {
      const jar: Jar = new Map();
      const back = await leave(jar, "?next=https%3A%2F%2Fevil.example%2F");
      const reply = await get(comeBack(back, GABE), jar);

      assert.equal(sentTo(reply), "/welcome?via=steam");
    });

    it("refuses a return used a second time", async () => {
      const jar: Jar = new Map();
      const back = await leave(jar);
      const kept: Jar = new Map(jar);
      const path = comeBack(back, GABE);

      await get(path, jar);
      const again: Jar = new Map(kept);
      const reply = await get(path, again);

      assert.equal(sentTo(reply), "/sign-in?next=%2Fboard&error=steam_failed");
      assert.equal(await whoIs(again), undefined);
      assert.equal((await db.select().from(sessions)).length, 1);
      // Steam was not asked a second time.
      assert.equal(asked.length, 1);
    });

    it("refuses a return that Steam does not stand behind", async () => {
      answer = NO;
      const jar: Jar = new Map();
      const reply = await get(comeBack(await leave(jar), GABE), jar);

      assert.equal(sentTo(reply), "/sign-in?next=%2Fboard&error=steam_failed");
      assert.equal((await db.select().from(users)).length, 0);
      assert.equal(await whoIs(jar), undefined);
    });

    it("says so when Steam cannot be reached", async () => {
      answer = "down";
      const jar: Jar = new Map();
      const reply = await get(comeBack(await leave(jar), GABE), jar);

      assert.equal(
        sentTo(reply),
        "/sign-in?next=%2Fboard&error=steam_unreachable",
      );
      assert.equal((await db.select().from(users)).length, 0);
    });

    it("refuses a return for a trip this browser did not start", async () => {
      const mine: Jar = new Map();
      const theirs: Jar = new Map();
      await leave(mine);
      const back = await leave(theirs);

      // Their return, asked for by my browser.
      const reply = await get(comeBack(back, GABE), mine);
      assert.equal(sentTo(reply), "/sign-in?next=%2Fboard&error=steam_failed");

      // And by a browser that started none.
      const none: Jar = new Map();
      const cold = await get(comeBack(back, GABE), none);
      assert.equal(sentTo(cold), "/sign-in?error=steam_failed");

      assert.equal(asked.length, 0);
      assert.equal((await db.select().from(users)).length, 0);
    });

    it("lets one trip be used once, whatever its answer", async () => {
      answer = NO;
      const jar: Jar = new Map();
      const back = await leave(jar);
      await get(comeBack(back, GABE), jar);

      // The trip's cookie went with the first answer.
      answer = YES;
      const reply = await get(comeBack(back, GABE), jar);
      assert.equal(sentTo(reply), "/sign-in?error=steam_failed");
      assert.equal((await db.select().from(users)).length, 0);
    });

    it("refuses a return that is too old, or from the future", async () => {
      for (const shift of [-6 * 60_000, 6 * 60_000]) {
        const jar: Jar = new Map();
        const back = await leave(jar);
        const moment = new Date(clock + shift).toISOString().slice(0, 19);
        const reply = await get(
          comeBack(back, GABE, {
            "openid.response_nonce": `${moment}Zabc`,
          }),
          jar,
        );

        assert.equal(
          sentTo(reply),
          "/sign-in?next=%2Fboard&error=steam_failed",
          String(shift),
        );
      }

      assert.equal(asked.length, 0);
      assert.equal((await db.select().from(users)).length, 0);
    });

    it("refuses a return whose fields do not hold up", async () => {
      const broken: Record<string, string>[] = [
        { "openid.op_endpoint": "https://evil.example/openid/login" },
        { "openid.claimed_id": "https://evil.example/openid/id/" + GABE },
        { "openid.signed": "signed,op_endpoint,return_to,response_nonce" },
      ];

      for (const more of broken) {
        const jar: Jar = new Map();
        const reply = await get(comeBack(await leave(jar), GABE, more), jar);
        assert.equal(
          sentTo(reply),
          "/sign-in?next=%2Fboard&error=steam_failed",
        );
      }

      assert.equal(asked.length, 0);
      assert.equal((await db.select().from(users)).length, 0);
    });

    it("says nothing went wrong when the player backs out on Steam", async () => {
      const jar: Jar = new Map();
      const back = await leave(jar);
      back.searchParams.set("openid.mode", "cancel");
      back.searchParams.set("openid.ns", "http://specs.openid.net/auth/2.0");

      const reply = await get(back.pathname + back.search, jar);
      assert.equal(
        sentTo(reply),
        "/sign-in?next=%2Fboard&error=steam_cancelled",
      );
      assert.equal(asked.length, 0);
    });

    it("keeps the nonce of a return it took, for a few minutes", async () => {
      const jar: Jar = new Map();
      await get(comeBack(await leave(jar), GABE), jar);

      const [kept] = await db.select().from(verifications);
      assert.match(kept.identifier, /^steam-nonce:2026-12-10T12:00:00Z/);
      assert.equal(kept.expiresAt.getTime(), clock + 5 * 60_000);
    });

    it("connects Steam to the account that asks for it", async () => {
      const { id, jar } = await emailPlayer("Alpha");
      const back = await leave(jar, "?link=1");
      const reply = await get(comeBack(back, GABE), jar);

      assert.equal(sentTo(reply), "/account?connected=steam");
      assert.equal((await db.select().from(users)).length, 1);

      const steamRows = await db
        .select()
        .from(accounts)
        .where(eq(accounts.providerId, "steam"));
      assert.deepEqual(
        steamRows.map((row) => [row.accountId, row.userId]),
        [[GABE, id]],
      );
      // Still the same player, still signed in.
      assert.equal((await whoIs(jar))?.id, id);

      // And Steam is now a way in to that account.
      const fresh: Jar = new Map();
      const signedIn = await get(comeBack(await leave(fresh), GABE), fresh);
      assert.equal(sentTo(signedIn), "/board?via=steam");
      assert.equal((await whoIs(fresh))?.id, id);
    });

    it("does not connect a Steam account that is someone else's", async () => {
      const owner: Jar = new Map();
      await get(comeBack(await leave(owner), GABE), owner);

      const { id, jar } = await emailPlayer("Bravo");
      const reply = await get(comeBack(await leave(jar, "?link=1"), GABE), jar);

      assert.equal(sentTo(reply), "/account?error=steam_taken");
      assert.equal((await db.select().from(accounts)).length, 2);
      assert.equal((await whoIs(jar))?.id, id);
    });

    it("does not connect a second Steam account", async () => {
      const { id, jar } = await emailPlayer("Charlie");
      await get(comeBack(await leave(jar, "?link=1"), GABE), jar);
      const reply = await get(
        comeBack(await leave(jar, "?link=1"), OTHER),
        jar,
      );

      assert.equal(sentTo(reply), "/account?error=steam_already");
      const steamRows = await db
        .select()
        .from(accounts)
        .where(eq(accounts.userId, id));
      assert.equal(
        steamRows.filter((row) => row.providerId === "steam").length,
        1,
      );
    });

    it("connects the same Steam account twice without harm", async () => {
      const { jar } = await emailPlayer("Delta");
      await get(comeBack(await leave(jar, "?link=1"), GABE), jar);
      const reply = await get(comeBack(await leave(jar, "?link=1"), GABE), jar);

      assert.equal(sentTo(reply), "/account?connected=steam");
      assert.equal((await db.select().from(accounts)).length, 2);
    });

    it("does not connect Steam to an account with an unconfirmed email", async () => {
      const { id, jar } = await emailPlayer("Foxtrot", false);

      // Refused before the trip.
      const before = await get("/api/auth/steam/sign-in?link=1", jar);
      assert.equal(sentTo(before), "/account?error=confirm_first");
      assert.equal(
        [...jar.keys()].some((name) => name.includes("steam")),
        false,
      );

      // And after it, had the email been confirmed when the trip began.
      await db
        .update(users)
        .set({ emailVerified: true })
        .where(eq(users.id, id));
      const back = await leave(jar, "?link=1");
      await db
        .update(users)
        .set({ emailVerified: false })
        .where(eq(users.id, id));
      const reply = await get(comeBack(back, GABE), jar);

      assert.equal(sentTo(reply), "/account?error=confirm_first");
      assert.equal((await db.select().from(accounts)).length, 1);
    });

    it("does not connect Steam for a sign-in made more than a day ago", async () => {
      const { jar } = await emailPlayer("Golf");

      // Refused before the trip.
      clock = Date.now() + 25 * 60 * 60 * 1000;
      const before = await get("/api/auth/steam/sign-in?link=1", jar);
      assert.equal(sentTo(before), "/account?error=not_recent");

      // And after it, for a trip begun while the sign-in was recent.
      clock = Date.now();
      const back = await leave(jar, "?link=1");
      clock = Date.now() + 25 * 60 * 60 * 1000;
      const reply = await get(comeBack(back, GABE), jar);

      assert.equal(sentTo(reply), "/account?error=not_recent");
      assert.equal((await db.select().from(accounts)).length, 1);
    });

    it("asks a signed-out player to sign in before connecting", async () => {
      const jar: Jar = new Map();
      const reply = await get("/api/auth/steam/sign-in?link=1", jar);

      assert.equal(sentTo(reply), "/sign-in?next=%2Faccount");
      assert.equal(jar.size, 0);
    });

    it("does not connect when the player signed out on the way", async () => {
      const { jar } = await emailPlayer("Echo");
      const back = await leave(jar, "?link=1");

      // Only the trip's own cookie is left.
      const trip: Jar = new Map(
        [...jar].filter(([name]) => name.includes("steam")),
      );
      assert.equal(trip.size, 1);
      const reply = await get(comeBack(back, GABE), trip);

      assert.equal(sentTo(reply), "/account?error=steam_failed");
      assert.equal((await db.select().from(accounts)).length, 1);
      // And it did not sign anyone in as the Steam player either.
      assert.equal(await whoIs(trip), undefined);
      assert.equal((await db.select().from(users)).length, 1);
    });
  },
);
