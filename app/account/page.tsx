import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Frame } from "@/components/frame";
import { ServiceLogo } from "@/components/service-logo";
import { VerifiedBadge } from "@/components/verified-badge";
import {
  isPlaceholderEmail,
  isService,
  SERVICE_NAMES,
  SERVICES,
  serviceProblem,
  USERNAME_HOLD_DAYS,
  usernameHeld,
  usernameHeldUntil,
  withNext,
} from "@/lib/account-rules";
import { db } from "@/lib/server/db";
import { servicesSetUp } from "@/lib/server/env";
import { currentUser } from "@/lib/server/session";
import { strategyCount } from "@/lib/server/users";
import { PasswordButton } from "./add-password";
import { ChangeUsername } from "./change-username";
import { DeleteAccount } from "./delete-account";
import { ConnectService, DisconnectService, TripNoted } from "./sign-in-ways";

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

const ROW = "flex flex-wrap items-center gap-x-4 gap-y-3 py-3";
const MARK =
  "grid size-10 shrink-0 place-items-center border border-edge bg-panel";

/** The account of whoever is signed in. Nobody else is shown any of it. */
async function Body({
  searchParams,
}: Pick<PageProps<"/account">, "searchParams">) {
  const [user, query] = await Promise.all([currentUser(), searchParams]);
  if (!user) redirect(withNext("/sign-in", "/account"));

  const name = user.displayUsername ?? user.username;
  // Someone who came in through another service and has yet to pick a name.
  if (!name) redirect("/welcome");

  const takes = taken(await strategyCount(db, user.id));
  // A username stays for a while from when it was picked.
  const heldUntil = usernameHeldUntil(user.usernameChangedAt ?? user.joinedAt);

  const hasEmail = !isPlaceholderEmail(user.email);
  const waysIn = Object.values(user.ways).filter(Boolean).length;
  const offered = servicesSetUp();
  // A service that is connected has its row whatever the settings say.
  const services = SERVICES.filter(
    (service) => user.ways[service] || offered.includes(service),
  );

  // A trip to a service that came back here says how it went in the address.
  const one = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : undefined;
  const connected = isService(query.connected) ? query.connected : undefined;
  const failed = one(query.error);
  const tripProblem = failed
    ? serviceProblem(failed, one(query.tried))
    : undefined;

  return (
    // The page is its owner's name and email all over, so a click on it is
    // left out of the visit counts, which know nobody. See the header's menu.
    <div className="ph-no-capture mt-6 space-y-5">
      <Frame className="p-6">
        <Label>Profile</Label>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <p className="flex flex-wrap items-center gap-2 font-display text-2xl text-white">
            {name}
            {user.verified && <VerifiedBadge />}
          </p>
          {!user.verified && !heldUntil && <ChangeUsername current={name} />}
        </div>
        <p className="mt-1 text-base text-text-dim">
          Joined {MONTH.format(user.joinedAt)} ·{" "}
          {user.verified ? (
            <>
              A verified username stays as it is. To change it,{" "}
              <Link
                href="/contact"
                prefetch={false}
                className="text-sky underline underline-offset-4 hover:text-white"
              >
                write to us
              </Link>
              .
            </>
          ) : heldUntil ? (
            usernameHeld(heldUntil)
          ) : (
            `A changed username stays for ${USERNAME_HOLD_DAYS} days.`
          )}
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
        <TripNoted connected={connected} />
        {connected && user.ways[connected] && (
          <p role="status" className="mt-3 text-base text-ice">
            {SERVICE_NAMES[connected]} is connected. You can sign in with it
            from now on.
          </p>
        )}
        {tripProblem && (
          <p role="alert" className="mt-3 text-base text-red-300">
            {tripProblem}
          </p>
        )}
        <ul className="mt-3 divide-y divide-edge/40">
          <li className={ROW}>
            <span
              aria-hidden="true"
              className={`${MARK} font-display text-sky`}
            >
              @
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="text-lg text-white">Email and password</p>
              <p className="text-base break-words text-text-dim">
                {hasEmail
                  ? `${user.email} · ${
                      user.ways.password
                        ? user.emailVerified
                          ? "confirmed"
                          : "not confirmed"
                        : "no password yet"
                    }`
                  : "An account made with Steam has no email."}
              </p>
            </div>
            {(user.ways.password || hasEmail) && (
              <PasswordButton has={user.ways.password} />
            )}
          </li>

          {services.map((service) => (
            <li key={service} className={ROW}>
              <span className={MARK}>
                <ServiceLogo service={service} className="size-6" />
              </span>
              <div className="min-w-0 flex-1 basis-40">
                <p className="text-lg text-white">{SERVICE_NAMES[service]}</p>
                <p className="text-base text-text-dim">
                  {user.ways[service]
                    ? waysIn === 1
                      ? "Connected · your only way to sign in"
                      : "Connected"
                    : "Not connected"}
                </p>
              </div>
              {user.ways[service] ? (
                <DisconnectService service={service} only={waysIn === 1} />
              ) : (
                user.emailVerified && <ConnectService service={service} />
              )}
            </li>
          ))}
        </ul>
        {!user.emailVerified && (
          <p className="mt-3 text-base text-text-dim">
            Confirm your email to connect another way to sign in.
          </p>
        )}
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

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl text-white">Account</h1>
      <Suspense>
        <Body searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
