import type { PostHog } from "posthog-js";
import { isHinted, takeVia, WELCOME, type Service } from "@/lib/accounts/rules";
import { asOneBoardPage } from "@/lib/board/visits";
import { analyticsHost } from "@/lib/site/analytics-hosts";
import { GAME } from "@/lib/site/links";
import { isTestCopy } from "@/lib/site/test-copy";

/**
 * The project's key at PostHog. It is public by design, since all it can do is
 * send events. Without one, as on a developer's machine or in a copy of the
 * site, nothing is recorded and the library is never downloaded. A test copy
 * of the site goes without one too, so that what is tried out there is not
 * counted with the real visits.
 */
const KEY = isTestCopy(process.env.NEXT_PUBLIC_VERCEL_ENV)
  ? undefined
  : process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

/**
 * Events go to PostHog through the site's own address, without the
 * visitor's cookies: a signed-in player's would otherwise travel with every
 * event. See `lib/site/analytics-hosts.ts`.
 */
const RELAY = analyticsHost({
  development: process.env.NODE_ENV === "development",
});

type SignInMethod = "email" | Service;

/** What was put on a squad, its unit or its whole side in the planner, or taken off. */
export type LoadoutChange =
  | { category: "level"; unit_slug: string; level: number }
  | {
      category: "tech" | "reinforcement" | "item";
      unit_slug: string;
      option: string;
      on: boolean;
    }
  | { category: "army_upgrade"; option: string; times: number }
  | { category: "building"; option: string; on: boolean };

/**
 * What a visitor did with the site's tools. The pages they open, the links
 * they follow and where they came from are recorded without being named here.
 */
type Events = {
  /** An option ticked or unticked in a filter menu. */
  filter_toggled: { filter: string; option: string; on: boolean };
  /** The unit grid put in another order. */
  unit_sort_changed: { by: string; high_first: boolean };
  /** A level set in the lab, or something put on the unit or taken off it. */
  lab_loadout_updated: { unit_slug: string } & (
    | { category: "level"; level: number }
    | {
        category:
          "tech" | "reinforcement" | "item" | "specialist" | "tower_upgrade";
        option: string;
        on: boolean;
      }
  );
  lab_loadout_cleared: { unit_slug: string };
  /** Another battlefield chosen in the planner. */
  board_changed: { board_id: string };
  board_squad_placed: { board_id: string; unit_slug: string; side: string };
  board_squad_moved: { board_id: string; unit_slug: string; side: string };
  /** Several squads picked together and moved as one. */
  board_squads_moved: { board_id: string; squad_count: number };
  board_cleared: { board_id: string; squad_count: number };
  /**
   * A level or an item set on a squad in the planner, a tech or a reinforcement
   * on its unit, a purchase for a whole army, or a building put up, taken down
   * or stood the other way round.
   */
  board_loadout_updated: { board_id: string; side: string } & LoadoutChange;
  /** The link to a layout copied, to be sent to someone. */
  board_layout_shared: { board_id: string; squad_count: number };
  sound_toggled: { muted: boolean };
  /** An account made. Which way in was used, and nothing about whose it is. */
  account_signed_up: { method: SignInMethod };
  account_signed_in: { method: SignInMethod };
  /** A service connected to an account that already had another way in. */
  account_method_linked: { method: Service };
  account_deleted: Record<string, never>;
  /** Save Strategy pressed: the save dialog, or the ask to sign in before it. */
  strategy_save_opened: { board_id: string; signed_in: boolean };
  /** A board published as a strategy. What it holds, and nothing of whose it is. */
  strategy_published: {
    board_id: string;
    squad_count: number;
    /** Whether it was saved from someone else's strategy. */
    copy: boolean;
    specialist_count: number;
    lineup_count: number;
    card_count: number;
    /** Whether the enemy's side has squads too. */
    enemy_side: boolean;
  };
  /** `words` is the title and the description. */
  strategy_updated: { board_id: string; part: "board" | "words" | "both" };
  strategy_deleted: { board_id: string };
  /** A strategy opened in the planner, by its author or by someone else. */
  strategy_opened_in_planner: { own: boolean };
  /** The list of strategies narrowed or sorted another way: what it shows now. */
  strategies_filtered: {
    board: string;
    sort: "top" | "new";
    current_update_only: boolean;
  };
  /** A vote on a strategy: up, down, or taken back with 0. */
  strategy_voted: { value: 1 | -1 | 0 };
  /** A message sent through the contact box. */
  contact_sent: { topic: "verified" | "other"; signed_in: boolean };
  /** A link followed to one of the stores that carry the game. */
  store_link_followed: {
    store: "steam" | "epic_games";
    place: "invitation" | "footer";
  };
};

let client: PostHog | undefined;
/** What happened before the library arrived. */
const waiting: [name: string, properties: object][] = [];

/** Records something a visitor did. Safe to call anywhere, with or without a key. */
export function track<Name extends keyof Events>(
  name: Name,
  properties: Events[Name],
) {
  if (!KEY) return;

  if (client) client.capture(name, properties);
  else waiting.push([name, properties]);
}

/** See `app/api/country/route.ts`. Nothing is lost if it cannot be had. */
async function country(): Promise<string | null> {
  try {
    const response = await fetch("/api/country");
    return response.ok ? (await response.json()).country : null;
  } catch {
    return null;
  }
}

async function load(key: string) {
  const [{ default: posthog }, from] = await Promise.all([
    import("posthog-js"),
    country(),
  ]);

  posthog.init(key, {
    api_host: RELAY,
    ui_host: "https://us.posthog.com",
    defaults: "2026-08-30",
    // No cookie is set and nothing is kept in the browser, so a visitor is
    // counted without being followed from one day to the next.
    cookieless_mode: "always",
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_feature_flags: true,
    capture_exceptions: true,
    capture_performance: { web_vitals: true },
    // PostHog looks no country up for a visit counted this way, so each event
    // carries the one the site was told, under the name PostHog's maps read.
    // The board's address changes with its layout. See `lib/board/visits.ts`.
    before_send: (event) => {
      if (event && from) event.properties.$geoip_country_code = from;
      return event && asOneBoardPage(event);
    },
  });

  client = posthog;
  for (const [name, properties] of waiting.splice(0)) {
    posthog.capture(name, properties);
  }
}

const STORES = [
  ["steam", GAME.steam],
  ["epic_games", GAME.epic],
] as const;

function noteStoreLink(event: MouseEvent) {
  const link =
    event.target instanceof Element ? event.target.closest("a") : null;
  const store = STORES.find(([, address]) => link?.href === address);
  if (!link || !store) return;

  track("store_link_followed", {
    store: store[0],
    place: link.closest("footer") ? "footer" : "invitation",
  });
}

/**
 * A sign-in through Discord or Google ends on a page loaded anew,
 * whose address says which service it was. That is counted once, and the
 * mark is taken out of the address before anything reads it. Whoever is new
 * lands on the page where a username is picked.
 */
function noteSignIn() {
  const { pathname, search, hash } = window.location;
  const taken = takeVia(search);
  if (taken.search === search) return;

  window.history.replaceState(null, "", pathname + taken.search + hash);

  if (!taken.service || !isHinted(document.cookie)) return;

  track(pathname === WELCOME ? "account_signed_up" : "account_signed_in", {
    method: taken.service,
  });
}

/**
 * Starts counting visits. The library is fetched once the page has loaded and
 * the browser has a quiet moment, so that counting a visit never slows one.
 */
export function startAnalytics() {
  noteSignIn();

  const key = KEY;
  if (!key) return;

  const start = () => void load(key).catch(() => {});
  const whenQuiet = () =>
    "requestIdleCallback" in window
      ? window.requestIdleCallback(start)
      : setTimeout(start, 1);

  if (document.readyState === "complete") whenQuiet();
  else window.addEventListener("load", whenQuiet, { once: true });

  document.addEventListener("click", noteStoreLink);
}
