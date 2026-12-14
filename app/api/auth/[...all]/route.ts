import { toNextJsHandler } from "better-auth/next-js";

import { auth } from "@/lib/server/auth";

// Sign-up, sign-in, sign-out and the rest of the sign-in library's endpoints.
export const { GET, POST } = toNextJsHandler((request) =>
  auth().handler(request),
);
