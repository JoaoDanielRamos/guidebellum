import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ServiceLogo } from "@/components/accounts/service-logo";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { FormProblem } from "@/components/ui/form-problem";
import { Frame } from "@/components/ui/frame";
import { LABEL } from "@/components/ui/labels";
import {
  isService,
  SERVICE_NAMES,
  SERVICES,
  serviceProblem,
  USERNAME_HOLD_DAYS,
  usernameHeld,
  usernameHeldUntil,
  WELCOME,
  withNext,
} from "@/lib/accounts/rules";
import { db } from "@/lib/server/db";
import { servicesSetUp } from "@/lib/server/env";
import { currentUser } from "@/lib/server/session";
import { socialsOf, strategyCount } from "@/lib/server/users";
import { monthOf } from "@/lib/site/dates";
import { ChangeUsername } from "./change-username";
import { MARK, ROW } from "./look";
import { DeleteAccount } from "./delete-account";
import { PasswordButton } from "./password-button";
import { ConnectService, DisconnectService, TripNoted } from "./sign-in-ways";
import { SocialsForm } from "./socials-form";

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
    <h2 className={`${LABEL} ${danger ? "text-red-300" : "text-sky"}`}>
      {children}
    </h2>
  );
}

/** What goes with a deleted account, each in words. */
function taken(strategies: number): string[] {
  if (strategies === 0) return ["your votes"];
  if (strategies === 1) return ["your strategy", "your votes"];
  return [`your ${strategies} strategies`, "your votes"];
}

const LIST = new Intl.ListFormat("en-GB");

/** The account of whoever is signed in. Nobody else is shown any of it. */
async function Body({
  searchParams,
}: Pick<PageProps<"/account">, "searchParams">) {
  const [user, query] = await Promise.all([currentUser(), searchParams]);
  if (!user) redirect(withNext("/sign-in", "/account"));

  const name = user.displayUsername ?? user.username;
  // Someone who came in through another service and has yet to pick a name.
  if (!name) redirect(WELCOME);

  const [strategies, socials] = await Promise.all([
    strategyCount(db, user.id),
    socialsOf(db, user.id),
  ]);
  const takes = taken(strategies);
  // A username stays for a while from when it was picked.
  const heldUntil = usernameHeldUntil(user.usernameChangedAt ?? user.joinedAt);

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
          Joined {monthOf(user.joinedAt)} ·{" "}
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
          Content creator or high MMR?{" "}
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
        <Label>Socials</Label>
        <p className="mt-2 text-base text-text-dim">
          Shown under your name on your player page and your strategies. Leave
          one empty and it is not shown.
        </p>
        <SocialsForm kept={socials} />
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
        <FormProblem problem={tripProblem} className="mt-3" />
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
                {user.email} ·{" "}
                {user.ways.password
                  ? user.emailVerified
                    ? "confirmed"
                    : "not confirmed"
                  : "no password yet"}
              </p>
            </div>
            <PasswordButton has={user.ways.password} />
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
          Removes {LIST.format(["your account", ...takes])}. This cannot be
          undone.
        </p>
        <div className="mt-4">
          <DeleteAccount name={name} takes={LIST.format(takes)} />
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
