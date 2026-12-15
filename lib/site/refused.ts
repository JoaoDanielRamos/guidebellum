/**
 * Why a server action did nothing, in words for the form that asked, and
 * which of the form's fields they are about.
 */
export type Refused<Field extends string = never> = {
  error: string;
  field?: Field;
};

/** Said when a request got no answer, or one the form has no words for. */
export const FAILED = "Something went wrong. Try again in a moment.";

/** Said to a player whose sign-in ended while the page was open. */
export const SIGNED_OUT = "You are signed out. Sign in and try again.";
