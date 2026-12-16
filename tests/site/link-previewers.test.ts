import assert from "node:assert/strict";
import { test } from "node:test";
import { BROWSER, DISGUISED } from "../../lib/site/link-previewers.ts";

/**
 * Whether a request with this user agent is sent the card: what the two
 * rewrites in `next.config.ts` do with the patterns, each matched against the
 * whole user agent.
 */
function previews(userAgent: string | undefined): boolean {
  const agent = userAgent ?? "";

  return (
    !new RegExp(`^${BROWSER}$`).test(agent) ||
    new RegExp(`^${DISGUISED}$`).test(agent)
  );
}

/** What each sends as its user agent when it fetches a link to preview it. */
const APPS = {
  Discord: "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
  "Discord, its other name":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.10; rv:38.0) Gecko/20100101 Firefox/38.0",
  "Steam chat": "Valve/Steam HTTP Client 1.0 (SteamChatURLLookup)",
  Bluesky:
    "Mozilla/5.0 (compatible; Bluesky Cardyb/1.1; +mailto:support@bsky.app)",
  Mastodon: "Mastodon/4.3.8 (http.rb/5.2.0; +https://mastodon.social/)",
  "Mastodon, older":
    "http.rb/5.1.1 (Mastodon/4.1.2; +https://mastodon.social/) Bot",
  Telegram: "TelegramBot (like TwitterBot)",
  WhatsApp: "WhatsApp/2.23.20.0",
  Reddit: "Mozilla/5.0 (compatible; redditbot/1.0; +http://www.reddit.com/)",
  Slack: "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
  X: "Twitterbot/1.0",
  Facebook:
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  LinkedIn:
    "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
  // Apple's Messages calls itself a browser and two crawlers at once.
  Messages:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
  Teams:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 SkypeUriPreview Preview/0.5 skype-url-preview@microsoft.com",
  "an app nobody has heard of": "SomeNewChatApp/1.0",
  "a command line": "curl/8.7.1",
};

/** Browsers, and the browsers inside the apps above and inside the game's launcher. */
const BROWSERS = {
  Chrome:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
  Edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0",
  Firefox:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0",
  "Firefox on a Mac":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:143.0) Gecko/20100101 Firefox/143.0",
  "Safari on a phone":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1",
  "Safari of some years ago":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
  "Chrome on a phone":
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
  "Steam's overlay":
    "Mozilla/5.0 (Windows; U; Windows NT 10.0; en-US; Valve Steam GameOverlay/1759461205) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.183 Safari/537.36",
  "Steam's own browser":
    "Mozilla/5.0 (Windows; U; Windows NT 10.0; en-US; Valve Steam Client/default/1759461205) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.183 Safari/537.36",
  "Discord's app":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) discord/1.0.9210 Chrome/134.0.6998.205 Electron/35.3.0 Safari/537.36",
  "Telegram's browser":
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36 Telegram-Android/11.14.1 (Google Pixel 8; Android 14; SDK 34; HIGH)",
  "Facebook's browser":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0;FBDV/iPhone15,2]",
  "X's browser":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/10.50",
};

for (const [app, agent] of Object.entries(APPS)) {
  test(`${app} is given a board's card`, () => {
    assert.equal(previews(agent), true);
  });
}

for (const [browser, agent] of Object.entries(BROWSERS)) {
  test(`${browser} is given the board`, () => {
    assert.equal(previews(agent), false);
  });
}

test("a browser that carries a chat app's name is still given the board", () => {
  // Only an app that fetches links and calls itself a browser needs naming.
  // The others say what they are without the word a browser has, and a
  // pattern for them could only catch a browser inside the app.
  for (const name of [
    "WhatsApp/2.24.10",
    "Mastodon/4.3",
    "Slackbot",
    "TelegramBot",
    "Discordbot/2.0",
    "LinkedInBot/1.0",
    "redditbot/1.0",
    "Bluesky Cardyb/1.1",
  ]) {
    assert.equal(previews(`${BROWSERS.Chrome} ${name}`), false, name);
  }
});

test("a request that says nothing of what sent it is given the card", () => {
  assert.equal(previews(undefined), true);
  assert.equal(previews(""), true);
});

test("the two patterns are ones a host's router can read", () => {
  // They are matched against the whole user agent, with no flags, and
  // routers know no looking ahead or behind and no group referred back to.
  for (const pattern of [BROWSER, DISGUISED]) {
    assert.doesNotMatch(pattern, /\(\?[=!<]|\\[1-9]/);
    assert.ok(pattern.startsWith(".*") && pattern.endsWith(".*"));
    assert.doesNotThrow(() => new RegExp(`^${pattern}$`));
  }
});
