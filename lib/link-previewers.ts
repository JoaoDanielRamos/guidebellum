/**
 * Who is asking for a board's address: a browser, or an app that fetches
 * the link to show it as a card where it was pasted.
 *
 * A browser is sent the board page, the same one at every address, and
 * reads the layout out of the address itself. So no board costs the server
 * anything to open. An app is sent a board's card, which is its title and
 * picture and nothing to run. The two rewrites in `next.config.ts` tell them
 * apart by the user agent, with the two patterns here.
 *
 * Each pattern is matched against the whole user agent, as written, large
 * and small letters apart.
 */

/**
 * Every browser has this word in its user agent, Chrome and Safari as
 * "like Gecko". What fetches links to preview them mostly says what it is
 * and has not, and so does anything else that is not a browser.
 */
export const BROWSER = ".*Gecko.*";

/**
 * The apps that say they are a browser as well, each by a name no browser
 * has, written as it is sent. An app that does not call itself a browser
 * needs no name here, and a name for it could only catch a browser that
 * carries the app's name.
 */
const NAMES = [
  // Apple's Messages calls itself Safari and these two at once.
  "facebookexternalhit",
  "Twitterbot",
  // Microsoft Teams calls itself Chrome.
  "SkypeUriPreview",
  // Discord fetches as Discordbot, and at times as this Firefox of 2015.
  "rv:38\\.0\\) Gecko/20100101 Firefox/38\\.0",
];

export const DISGUISED = `.*(?:${NAMES.join("|")}).*`;
