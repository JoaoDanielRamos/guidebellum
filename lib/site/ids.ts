/*
 * The ids the site gives out itself, to strategies and to messages.
 */

const ID_LENGTH = 10;
const ID_CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const ID = new RegExp(`^[A-Za-z0-9]{${ID_LENGTH}}$`);

/**
 * Whether a text is shaped like one. It says nothing of whether it was given
 * out.
 */
export function isId(text: unknown): text is string {
  return typeof text === "string" && ID.test(text);
}

/** A new id: ten random letters and digits, too many to come out twice. */
export const newId = () =>
  Array.from(
    crypto.getRandomValues(new Uint32Array(ID_LENGTH)),
    (drawn) => ID_CHARACTERS[drawn % ID_CHARACTERS.length],
  ).join("");
