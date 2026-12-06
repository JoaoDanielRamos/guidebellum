/** An event as PostHog is about to send it. */
type Sent = { event: string; properties: Record<string, unknown> };

const BOARD = "/board";

/** The names PostHog gives the path of a page on an event. */
const PATHS = [
  "$pathname",
  "$prev_pageview_pathname",
  "$session_entry_pathname",
];
/** The names it gives a page's whole address. */
const ADDRESSES = ["$current_url", "$session_entry_url"];

/** Whether a path is the board's, with a layout's code after it or without. */
function isBoard(path: unknown): boolean {
  return (
    typeof path === "string" &&
    (path === BOARD || path.startsWith(`${BOARD}/`))
  );
}

/** An address without the code of a layout. One that is not the board's comes back as it was. */
function withoutCode(address: unknown): unknown {
  if (typeof address !== "string") return address;

  try {
    const url = new URL(address);
    if (!isBoard(url.pathname)) return address;

    url.pathname = BOARD;
    return url.href;
  } catch {
    return address;
  }
}

/**
 * An event with every address of the board counted as the one board page.
 * The board keeps its layout in its address, which so changes with each edit
 * and is different for each layout shared. Left as they are, the edits would
 * be counted as pages opened, and each layout as a page of its own.
 *
 * Nothing comes back for a page view that opened no page, which is one from
 * an address of the board to another. How the address changed does not tell
 * an edit from a page opened: both replace it, since the site's router
 * replaces the address after Back and Forward too.
 */
export function asOneBoardPage<E extends Sent>(event: E): E | null {
  const { properties } = event;

  if (
    event.event === "$pageview" &&
    isBoard(properties.$pathname) &&
    isBoard(properties.$prev_pageview_pathname)
  ) {
    return null;
  }

  const counted: Record<string, unknown> = {};

  for (const name of PATHS) {
    if (isBoard(properties[name]) && properties[name] !== BOARD) {
      counted[name] = BOARD;
    }
  }
  for (const name of ADDRESSES) {
    const address = withoutCode(properties[name]);
    if (address !== properties[name]) counted[name] = address;
  }

  return Object.keys(counted).length > 0
    ? { ...event, properties: { ...properties, ...counted } }
    : event;
}
