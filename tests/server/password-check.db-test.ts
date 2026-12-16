import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, beforeEach, describe, it } from "node:test";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { isPasswordCompromised } from "better-auth/plugins/haveibeenpwned";
import { username } from "better-auth/plugins/username";

import { LEAKED_CODE, PASSWORD_LEAKED } from "../../lib/accounts/rules.ts";
import * as schema from "../../lib/server/db/schema.ts";
import { testDb } from "./db/test-db.ts";
import { passwordCheck } from "../../lib/server/password-check.ts";

const { users } = schema;

const SITE = "http://localhost:3000";

/** A password everybody knows, and where the list of leaks keeps it. */
const LEAKED = "password123";
const LEAKED_RANGE = "https://api.pwnedpasswords.com/range/CBFDA";
const LEAKED_LINE = "C6008F9CAB4083784CBD1874F76618D2A97:251682";
/** A line every range has here: some other password's, never seen leaked. */
const OTHER_LINE = "0018A45C4D1DEF81644B54AB7F969B88D65:0";

const test = testDb();

describe(
  "refusing passwords that have leaked",
  { skip: test ? false : "TEST_DATABASE_URL is not set" },
  () => {
    const { db, reset, close } = test!;

    /** What the list of leaks was asked, and whether it answers at all. */
    let asked: string[] = [];
    let down = false;

    const real = globalThis.fetch;
    globalThis.fetch = async (input) => {
      const address =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      asked.push(address);

      if (down) return new Response("", { status: 503 });
      return new Response(
        address === LEAKED_RANGE
          ? `${LEAKED_LINE}\r\n${OTHER_LINE}`
          : OTHER_LINE,
      );
    };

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
      plugins: [username(), passwordCheck()],
    });

    after(async () => {
      globalThis.fetch = real;
      await close();
    });

    beforeEach(async () => {
      await reset();
      asked = [];
      down = false;
    });

    const unleaked = () => randomBytes(18).toString("base64url");

    function signUp(name: string, password: string) {
      return auth.api.signUpEmail({
        body: {
          email: `${name}@example.com`,
          password,
          name,
          username: name,
        },
        returnHeaders: true,
      });
    }

    /** The cookies a reply set, as the next request carries them. */
    function cookiesOf(headers: Headers): Headers {
      return new Headers({
        cookie: headers
          .getSetCookie()
          .map((line) => line.split(";")[0])
          .join("; "),
      });
    }

    const refusedAsLeaked = (error: unknown) => {
      const body = (error as { body?: { code?: string; message?: string } })
        .body;

      assert.equal(body?.code, LEAKED_CODE);
      assert.equal(body?.message, PASSWORD_LEAKED);
      return true;
    };

    it("refuses a leaked password at sign-up", async () => {
      await assert.rejects(signUp("leaky", LEAKED), refusedAsLeaked);

      assert.deepEqual(await db.select().from(users), []);
    });

    it("takes a password that has not leaked, sending only a hash prefix", async () => {
      await signUp("careful", unleaked());

      assert.equal((await db.select().from(users)).length, 1);
      assert.equal(asked.length > 0, true);
      for (const address of asked) {
        assert.match(address, /\/range\/[0-9A-F]{5}$/);
      }
    });

    it("tells a leaked password apart where the library does not look", async () => {
      // Adding a password to an account made through a service goes past
      // the library's own check, so the site asks the list itself.
      assert.equal(await isPasswordCompromised(LEAKED), true);
      assert.equal(await isPasswordCompromised(unleaked()), false);
      for (const address of asked) {
        assert.match(address, /\/range\/[0-9A-F]{5}$/);
      }

      down = true;
      await assert.rejects(isPasswordCompromised(unleaked()));
    });

    it("checks a changed password", async () => {
      const first = unleaked();
      const { headers } = await signUp("changer", first);

      await assert.rejects(
        auth.api.changePassword({
          body: { newPassword: LEAKED, currentPassword: first },
          headers: cookiesOf(headers),
        }),
        refusedAsLeaked,
      );
    });

    it("refuses when leaks cannot be checked", async () => {
      down = true;

      await assert.rejects(signUp("unlucky", unleaked()), (error) => {
        assert.equal((error as { statusCode?: number }).statusCode, 500);
        return true;
      });

      assert.deepEqual(await db.select().from(users), []);
    });
  },
);
