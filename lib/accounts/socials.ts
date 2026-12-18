/**
 * The networks a player can link from their page, in the order they show.
 * A player gives only their handle and the site writes the link, so a link
 * can lead nowhere but to the network.
 */
export const NETWORKS = [
  {
    id: "x",
    name: "X",
    hosts: ["x.com/", "twitter.com/"],
    address: "x.com/",
    handle: /^[A-Za-z0-9_]{1,15}$/,
    link: (handle: string) => `https://x.com/${handle}`,
    shown: (handle: string) => handle,
  },
  {
    id: "instagram",
    name: "Instagram",
    hosts: ["instagram.com/"],
    address: "instagram.com/",
    // No dot at either end, and never two in a row.
    handle: /^(?!\.)(?!.*\.\.)(?!.*\.$)[A-Za-z0-9._]{1,30}$/,
    link: (handle: string) => `https://www.instagram.com/${handle}/`,
    shown: (handle: string) => handle,
  },
  {
    id: "twitch",
    name: "Twitch",
    hosts: ["twitch.tv/"],
    address: "twitch.tv/",
    handle: /^[A-Za-z0-9][A-Za-z0-9_]{3,24}$/,
    link: (handle: string) => `https://www.twitch.tv/${handle}`,
    shown: (handle: string) => handle,
  },
  {
    id: "youtube",
    name: "YouTube",
    // Only an address with the @ names a handle: one without is a video's
    // or an old kind of channel address.
    hosts: ["youtube.com/@"],
    address: "youtube.com/@",
    // shortcut: Latin letters only, though YouTube allows handles in other
    // scripts too; widen the rule when a player asks for one.
    handle: /^[A-Za-z0-9._-]{3,30}$/,
    link: (handle: string) => `https://www.youtube.com/@${handle}`,
    shown: (handle: string) => `@${handle}`,
  },
] as const;

export type NetworkId = (typeof NETWORKS)[number]["id"];

/** A player's handles, by network. A network they have not given is left out. */
export type Socials = Partial<Record<NetworkId, string>>;

/**
 * The longest a field may be: room for a pasted address with its query.
 * Longer text is refused before any rule runs on it, which some of them would
 * take a long time over.
 */
const TYPED_MAX = 200;

const networkOf = (id: string) => NETWORKS.find((network) => network.id === id);

/**
 * The handle in what a player typed: the handle itself, with an @ before it
 * or not, or the address of their page on that network. What is not one of
 * those is given back with its slashes, so that no rule takes it.
 */
export function handleIn(id: NetworkId, typed: string): string {
  const hosts = networkOf(id)!
    .hosts.map((host) => host.replaceAll(".", "\\."))
    .join("|");

  return typed
    .trim()
    .replace(new RegExp(`^(?:https?://)?(?:www\\.|m\\.)?(?:${hosts})`, "i"), "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
    .replace(/^@/, "");
}

/**
 * A player's socials as a form sent them, checked against each network's
 * rules: the handles to keep, or what is wrong, naming the network.
 */
export function readSocials(
  sent: unknown,
): { socials: Socials } | { problem: string; field?: NetworkId } {
  const wrong = { problem: "Those socials could not be read." };
  if (typeof sent !== "object" || sent === null || Array.isArray(sent)) {
    return wrong;
  }

  const socials: Socials = {};
  for (const [id, typed] of Object.entries(sent)) {
    const network = networkOf(id);
    if (!network || typeof typed !== "string") return wrong;

    const problem = {
      problem: `Check your ${network.name} username.`,
      field: network.id,
    };
    if (typed.length > TYPED_MAX) return problem;

    const handle = handleIn(network.id, typed);
    if (!handle) continue;
    if (!network.handle.test(handle)) return problem;
    socials[network.id] = handle;
  }

  return { socials };
}

/** A social link as a page shows it. */
export type SocialLink = {
  id: NetworkId;
  name: string;
  href: string;
  /** The handle as the network writes it. */
  shown: string;
};

/**
 * The links to a player's socials, in the networks' order. A handle that no
 * longer meets its network's rule is not linked to.
 */
export function socialLinks(socials: Socials): SocialLink[] {
  return NETWORKS.flatMap(({ id, name, handle: rule, link, shown }) => {
    const handle = socials[id];
    return handle && rule.test(handle)
      ? [{ id, name, href: link(handle), shown: shown(handle) }]
      : [];
  });
}
