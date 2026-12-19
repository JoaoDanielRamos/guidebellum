"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { Frame, frameStyles } from "@/components/ui/frame";
import { ChevronDownIcon } from "@/components/ui/icons";
import {
  MENU_ITEM as ITEM,
  MENU_PANEL,
  usePopoverMenu,
} from "@/components/ui/popover-menu";
import { isOwnerNow } from "@/lib/accounts/actions";
import { authClient } from "@/lib/accounts/auth-client";
import { WELCOME, withNext } from "@/lib/accounts/rules";
import { forgetHint, useSignedInHint } from "@/lib/accounts/signed-in-hint";
import { useIsLive } from "@/lib/site/use-is-live";

const HEIGHT = "h-9 sm:h-10";
// The links stand side by side, so they share a size. Black with a bright
// edge, or the main blue: the header's art behind them is busy.
const LINK = `flex ${HEIGHT} items-center px-3 font-display text-sm whitespace-nowrap text-white sm:px-4`;
const PLATE = `${frameStyles({ shape: "button", tone: "lit" })} ${LINK} after:transition-colors hover:after:bg-panel`;
const MAIN_PLATE = `${frameStyles({ shape: "button", tone: "active" })} ${LINK} transition duration-150 hover:brightness-125 active:brightness-95`;

/**
 * Visits are counted without knowing who makes them, and a click is recorded
 * with the words and the address of what was clicked. Here those would be
 * the player's own name, so the counting skips whatever carries this.
 */
const UNCOUNTED = "ph-no-capture";

/** The pages of signing in themselves. Nobody wants to be sent back to one. */
const ACCOUNT_PAGES = [
  "/sign-in",
  "/sign-up",
  "/check-your-email",
  "/forgot-password",
  "/reset-password",
  WELCOME,
];

/** What every visitor gets first, and keeps unless they prove to be signed in. */
export function SignInLinks({ next = "/" }: { next?: string }) {
  // Most visitors never sign in, so the pages are not fetched ahead.
  return (
    <div className="flex gap-2">
      <Link
        href={withNext("/sign-in", next)}
        prefetch={false}
        className={PLATE}
      >
        Sign In
      </Link>
      {/* A phone has room for one. The sign-in page links on to it. */}
      <Link
        href={withNext("/sign-up", next)}
        prefetch={false}
        className={`${MAIN_PLATE} max-sm:hidden`}
      >
        Sign Up
      </Link>
    </div>
  );
}

function SignedOut() {
  const pathname = usePathname();
  // The path is the browser's. A page built ahead of time can be served at
  // another address than it was built for, as the board is, so the way back
  // joins the links only once the page is on screen.
  const isLive = useIsLive();

  return (
    <SignInLinks
      next={isLive && !ACCOUNT_PAGES.includes(pathname) ? pathname : "/"}
    />
  );
}

type AccountMenuProps = {
  /** The username as its owner typed it, which is how their page's address has it. */
  name: string;
  verified: boolean;
};

/**
 * Whether the signed-in player is the site's owner, asked once for as long
 * as the page stays loaded, when the menu is first opened. Signing out
 * loads the page anew, so the answer never outlives its account.
 */
let ownerAsked: Promise<boolean> | undefined;

function AccountMenu({ name, verified }: AccountMenuProps) {
  const { open, close, button, panel } = usePopoverMenu();
  const [owner, setOwner] = useState(false);

  async function signOut() {
    try {
      await authClient.signOut();
    } finally {
      // The page loaded anew, so that nothing on it still shows the account.
      window.location.reload();
    }
  }

  return (
    <>
      <button
        {...button}
        type="button"
        className={`${UNCOUNTED} ${frameStyles({ shape: "button", tone: open ? "picked" : "lit" })} flex ${HEIGHT} min-w-0 items-center gap-2 pr-3 pl-4 text-lg whitespace-nowrap text-white ${open ? "" : "hover:after:bg-panel"}`}
      >
        <span className="max-w-24 truncate sm:max-w-40 lg:max-w-none">
          {name}
        </span>
        {/* A phone has no room for it beside the wordmark. */}
        {verified && <VerifiedBadge className="max-sm:hidden" />}
        <ChevronDownIcon className="size-3.5 shrink-0 text-sky" />
      </button>

      {/* The header cannot cut it off: it lies over the whole page. */}
      <div
        {...panel}
        onToggle={(event) => {
          panel.onToggle(event);
          if (event.newState !== "open") return;

          ownerAsked ??= isOwnerNow().catch(() => false);
          void ownerAsked.then(setOwner);
        }}
        className={`${UNCOUNTED} ${MENU_PANEL} w-56`}
      >
        <Frame tone="lit" className="py-2">
          <Link
            href={`/players/${name}`}
            prefetch={false}
            onClick={close}
            className={ITEM}
          >
            My Strategies
          </Link>
          {owner && (
            <Link
              href="/admin"
              prefetch={false}
              onClick={close}
              className={`${ITEM} text-credit-soft`}
            >
              Admin
            </Link>
          )}
          <Link
            href="/account"
            prefetch={false}
            onClick={close}
            className={ITEM}
          >
            Account
          </Link>
          <div className="my-1 h-px bg-edge/50" />
          <button
            type="button"
            onClick={signOut}
            className={`${ITEM} text-text-dim`}
          >
            Sign Out
          </button>
        </Frame>
      </div>
    </>
  );
}

function SignedIn() {
  const { data, isPending, error } = authClient.useSession();
  // Only an answer that names nobody says so. A request that failed, or was
  // cut short by leaving the page, says nothing about who is signed in.
  const nobody = !isPending && !data && !error;

  // The mark outlived its session. Without it the next page asks nothing.
  useEffect(() => {
    if (nobody) forgetHint();
  }, [nobody]);

  if (!data) return <SignedOut />;

  const { user } = data;
  // Someone who came in through another service and has yet to pick a name.
  if (!user.username) {
    return (
      <Link href={WELCOME} prefetch={false} className={`${PLATE} min-w-0`}>
        {/* A phone's bar has room for the short one, cut short on the narrowest. */}
        <span className="truncate sm:hidden">Pick a Name</span>
        <span className="max-sm:hidden">Pick a Username</span>
      </Link>
    );
  }

  return (
    <AccountMenu
      name={user.displayUsername ?? user.username}
      verified={Boolean(user.verifiedAt)}
    />
  );
}

/**
 * The header's corner for the account. It shows Sign In and Sign Up to
 * everyone, and asks who is signed in only where the browser carries the mark
 * that someone is: then the username, the Verified badge and a menu take
 * their place.
 */
export function AccountCorner() {
  return useSignedInHint() ? <SignedIn /> : <SignedOut />;
}
