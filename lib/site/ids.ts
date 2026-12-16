/*
 * The ids the site gives out itself, to strategies and to messages.
 */

const ID_LENGTH = 10;
const ID_CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const ID = new RegExp(`^[A-Za-z0-9]{${ID_LENGTH}}$`);

/**
 * A byte below this picks every character equally often: it is the largest
 * multiple of their number that a byte can reach. The few bytes from it up
 * are thrown away, or the first characters would come up more than the rest.
 */
const ID_FAIR = 256 - (256 % ID_CHARACTERS.length);

/**
 * Whether a text is shaped like one. It says nothing of whether it was given
 * out.
 */
export function isId(text: unknown): text is string {
  return typeof text === "string" && ID.test(text);
}

/**
 * A new id: ten random letters and digits. Two could come out the
 * same, once in a very long while, so whoever stores one tries again then.
 */
export function newId(
  random: (bytes: Uint8Array) => Uint8Array = (bytes) =>
    crypto.getRandomValues(bytes),
): string {
  let id = "";

  // One draw is nearly always enough. A source that never gives a byte that
  // can be used is broken, and is not waited on.
  for (let draws = 0; id.length < ID_LENGTH; draws += 1) {
    if (draws === 32) throw new Error("No random bytes to make an id from.");

    for (const byte of random(new Uint8Array(2 * ID_LENGTH))) {
      if (byte < ID_FAIR && id.length < ID_LENGTH) {
        id += ID_CHARACTERS[byte % ID_CHARACTERS.length];
      }
    }
  }

  return id;
}
