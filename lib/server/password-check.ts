import "server-only";

import {
  haveIBeenPwned,
  isPasswordCompromised,
} from "better-auth/plugins/haveibeenpwned";

import { PASSWORD_LEAKED } from "../accounts/rules.ts";

/** The ways of setting a password that the library lets be checked. */
export const CHECKED_PATHS = [
  "/sign-up/email",
  "/change-password",
  "/reset-password",
];

/**
 * Refuses a password that is on the public list of leaked ones, since those
 * are the first an attacker tries. Only the first five characters of the
 * password's hash leave the server, which thousands of passwords share. When
 * the list cannot be asked, the password is refused rather than let through
 * unchecked.
 */
export function passwordCheck() {
  return haveIBeenPwned({
    paths: CHECKED_PATHS,
    customPasswordCompromisedMessage: PASSWORD_LEAKED,
  });
}

/**
 * Whether a password is on that list, asked in the same way. For the one way
 * of setting a password the check above cannot see: giving one to an account
 * made through a service, which the library only does from the server. It
 * throws when the list cannot be asked.
 */
export function passwordLeaked(password: string): Promise<boolean> {
  return isPasswordCompromised(password);
}
