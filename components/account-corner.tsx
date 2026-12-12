"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type FocusEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { isOwnerNow } from "@/app/account/actions";
import { Frame, frameStyles } from "@/components/frame";
import { ChevronDownIcon } from "@/components/icons";
import { VerifiedBadge } from "@/components/verified-badge";
import { withNext } from "@/lib/account-rules";
import { authClient } from "@/lib/auth-client";
import { forgetHint, useSignedInHint } from "@/lib/signed-in-hint";

const HEIGHT = "h-9 sm:h-10";
const PLATE = `${frameStyles({ shape: "button", tone: "raised" })} flex ${HEIGHT} items-center px-3 font-display text-sm whitespace-nowrap text-sky transition-colors hover:text-white hover:before:bg-edge-bright sm:px-4`;
const ITEM =
  "block w-full px-4 py-2 text-left text-lg hover:bg-panel hover:text-white";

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
  "/welcome",
];

/** What every visitor gets first, and keeps unless they prove to be signed in. */
export function SignInLink({ next = "/" }: { next?: string }) {
  return (
    // Most visitors never sign in, so the page is not fetched ahead.
    <Link href={withNext("/sign-in", next)} prefetch={false} className={PLATE}>
      Sign In
    </Link>
  );
}

const never = () => () => {};

function SignedOut() {
  const pathname = usePathname();
  // The path is the browser's. A page built ahead of time can be served at
  // another address than it was built for, as the board is, so the way back
  // joins the link only once the page is on screen.
  const onScreen = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  return (
    <SignInLink
      next={onScreen && !ACCOUNT_PAGES.includes(pathname) ? pathname : "/"}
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
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [owner, setOwner] = useState(false);

  // The menu is pinned to the screen and its button is not, so it does not
  // outlast a scroll or a change of the window's size.
  useEffect(() => {
    if (!open) return;

    const close = () => panel.current?.hidePopover();
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const close = () => panel.current?.hidePopover();

  // Moving on with the keyboard puts the menu away, as a press elsewhere does.
  function leave(event: FocusEvent) {
    const to = event.relatedTarget;
    if (!(to instanceof Node)) return;
    if (to !== button.current && !panel.current?.contains(to)) close();
  }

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
        ref={button}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        onBlur={leave}
        className={`${UNCOUNTED} ${frameStyles({ shape: "button", tone: open ? "picked" : "raised" })} flex ${HEIGHT} items-center gap-2 pr-3 pl-4 text-lg whitespace-nowrap text-white hover:before:bg-edge-bright`}
      >
        <span className="max-w-24 truncate sm:max-w-40 lg:max-w-none">
          {name}
        </span>
        {/* A phone has no room for it beside the wordmark. */}
        {verified && <VerifiedBadge className="max-sm:hidden" />}
        <ChevronDownIcon className="size-3.5 shrink-0 text-sky" />
      </button>

      {/*
       * The browser's own popover: it lies over the whole page, where the
       * header cannot cut it off, closes on Escape or a press elsewhere, and
       * comes right after its button for the keyboard.
       */}
      <div
        ref={panel}
        id={id}
        popover="auto"
        onBlur={leave}
        onBeforeToggle={(event) => {
          if (event.newState !== "open" || !button.current) return;

          const box = button.current.getBoundingClientRect();
          const menu = event.currentTarget;
          menu.style.top = `${box.bottom + 8}px`;
          menu.style.right = `${document.documentElement.clientWidth - box.right}px`;
        }}
        onToggle={(event) => {
          const opened = event.newState === "open";
          setOpen(opened);
          if (!opened) return;

          ownerAsked ??= isOwnerNow().catch(() => false);
          void ownerAsked.then(setOwner);
        }}
        className={`${UNCOUNTED} fixed inset-auto m-0 w-56 overflow-visible border-0 bg-transparent p-0 text-text drop-shadow-[0_0.75rem_1.5rem_rgb(0_0_0/0.6)]`}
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
      <Link href="/welcome" prefetch={false} className={PLATE}>
        Pick a Username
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
 * The header's corner for the account. It shows Sign In to everyone, and
 * asks who is signed in only where the browser carries the mark that someone
 * is: then the username, the Verified badge and a menu take its place.
 */
export function AccountCorner() {
  return useSignedInHint() ? <SignedIn /> : <SignedOut />;
}
