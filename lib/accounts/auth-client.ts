import {
  inferAdditionalFields,
  usernameClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { Auth } from "../server/auth.ts";

/** The browser's way to the sign-in endpoints, at the site's own address. */
export const authClient = createAuthClient({
  plugins: [usernameClient(), inferAdditionalFields<Auth>()],
});

/** Said when the endpoints have had too many requests from one place. */
export const TOO_MANY = "Too many tries. Wait a little, then try again.";

/** Said when a request got no answer, or one the form has no words for. */
export const FAILED = "Something went wrong. Try again in a moment.";
