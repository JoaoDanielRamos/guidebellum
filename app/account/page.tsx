import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Frame } from "@/components/frame";
import { VerifiedBadge } from "@/components/verified-badge";
import { isPlaceholderEmail, withNext } from "@/lib/account-rules";
import { db } from "@/lib/server/db";
import { currentUser } from "@/lib/server/session";
import { strategyCount } from "@/lib/server/users";
import { ChangePassword } from "./change-password";
import { DeleteAccount } from "./delete-account";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false },
};

function Label({
  danger,
  children,
}: {
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <h2
      className={`font-display text-xs tracking-[0.12em] uppercase ${
        danger ? "text-red-300" : "text-sky"
      }`}
    >
      {children}
    </h2>
  );
}

const MONTH = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** What goes with a deleted account, in words. */
function taken(strategies: number): string {
  if (strategies === 0) return "your votes";
  if (strategies === 1) return "your strategy and your votes";
  return `your ${strategies} strategies and your votes`;
}

/** The account of whoever is signed in. Nobody else is shown any of it. */
async function Body() {
  const user = await currentUser();
  if (!user) redirect(withNext("/sign-in", "/account"));

  const name = user.displayUsername ?? user.username;
  // Someone who came in through another service and has yet to pick a name.
  if (!name) redirect("/welcome");

  const takes = taken(await strategyCount(db, user.id));

  return (
    // The page is its owner's name and email all over, so a click on it is
    // left out of the visit counts, which know nobody. See the header's menu.
    <div className="ph-no-capture mt-6 space-y-5">
      <Frame className="p-6">
        <Label>Profile</Label>
        <p className="mt-4 flex flex-wrap items-center gap-2 font-display text-2xl text-white">
          {name}
          {user.verified && <VerifiedBadge />}
        </p>
        <p className="text-base text-text-dim">
          Joined {MONTH.format(user.joinedAt)} · Usernames cannot be changed.
        </p>
        <p className="mt-4 text-base text-text-dim">
          Known in the community?{" "}
          <Link
            href="/contact?topic=verified"
            prefetch={false}
            className="text-sky underline underline-offset-4 hover:text-white"
          >
            Ask for the Verified badge
          </Link>
        </p>
      </Frame>

      <Frame className="p-6">
        <Label>Ways to Sign In</Label>
        <ul className="mt-3 divide-y divide-edge/40">
          <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center border border-edge bg-panel font-display text-sky"
            >
              @
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="text-lg text-white">Email and password</p>
              {!isPlaceholderEmail(user.email) && (
                <p className="text-base break-words text-text-dim">
                  {user.email} ·{" "}
                  {user.emailVerified ? "confirmed" : "not confirmed"}
                </p>
              )}
            </div>
            <ChangePassword />
          </li>
        </ul>
      </Frame>

      <Frame tone="danger" className="p-6">
        <Label danger>Delete Account</Label>
        <p className="mt-3 text-lg">
          Removes your account{takes.includes(" and ") ? ", " : " and "}
          {takes}. This cannot be undone.
        </p>
        <div className="mt-4">
          <DeleteAccount name={name} takes={takes} />
        </div>
      </Frame>
    </div>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl text-white">Account</h1>
      <Suspense>
        <Body />
      </Suspense>
    </div>
  );
}
