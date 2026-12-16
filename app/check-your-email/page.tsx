import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AuthPanel } from "@/components/accounts/auth-panel";
import { buttonStyles } from "@/components/ui/button";
import {
  CONFIRM_LINK,
  maskEmail,
  safeNext,
  withNext,
} from "@/lib/accounts/rules";
import { currentUser } from "@/lib/server/session";
import { SendAgain } from "./send-again";

export const metadata: Metadata = {
  title: "Check Your Email",
  robots: { index: false },
};

const QUIET = "text-base text-sky underline-offset-4 hover:underline";

function Heading({ children }: { children: ReactNode }) {
  return <h1 className="font-display text-3xl text-white">{children}</h1>;
}

/**
 * Where a new account is sent, and where the link in the confirmation email
 * lands. What it says depends on who is signed in and on how the link fared.
 */
async function Body({
  searchParams,
}: Pick<PageProps<"/check-your-email">, "searchParams">) {
  const [user, query] = await Promise.all([currentUser(), searchParams]);
  const one = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : undefined;
  const next = safeNext(one(query.next));
  const back = (
    <Link href={next} className={QUIET}>
      Back to the Site
    </Link>
  );

  // The link was used up or ran out. Someone who is confirmed already needs no new one.
  if (query.error !== undefined && !user?.emailVerified) {
    return (
      <>
        <Heading>That Link No Longer Works</Heading>
        <p className="mt-6 text-xl text-text">
          A confirmation link works for {CONFIRM_LINK.words}, and only the
          newest one counts.
        </p>
        {user ? (
          <div className="mt-6">
            <SendAgain />
          </div>
        ) : (
          <p className="mt-6">
            <Link
              href={withNext("/sign-in", "/check-your-email")}
              className={buttonStyles("main")}
            >
              Sign In
            </Link>
            <span className="mt-3 block text-lg text-text-dim">
              Then you can have a new one sent.
            </span>
          </p>
        )}
      </>
    );
  }

  // Without a session the page knows only that the link brought someone here.
  if (user?.emailVerified || (!user && query.confirmed !== undefined)) {
    return (
      <>
        <Heading>Email Confirmed</Heading>
        <p className="mt-6 text-xl text-text">
          Your account is confirmed. You can publish strategies and vote.
        </p>
        <div className="mt-6 flex items-center justify-between gap-4">
          {user ? (
            back
          ) : (
            <Link
              href={withNext("/sign-in", next)}
              className={buttonStyles("main")}
            >
              Sign In
            </Link>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <Heading>Check Your Email</Heading>
      <p className="mt-6 text-xl text-text">
        We sent a link to{" "}
        {user ? (
          <span className="text-white">{maskEmail(user.email)}</span>
        ) : (
          "your email"
        )}
        . Open it to confirm your account.
      </p>
      <p className="mt-3 text-lg text-text-dim">
        Until then you can sign in and look around, but not publish strategies
        or vote. The link works for {CONFIRM_LINK.words}.
      </p>
      <div className="mt-6 flex items-start justify-between gap-4">
        {user ? (
          <SendAgain />
        ) : (
          <Link
            href={withNext("/sign-in", "/check-your-email")}
            className={QUIET}
          >
            Sign in to have it sent again
          </Link>
        )}
        <span className="pt-2">{back}</span>
      </div>
    </>
  );
}

export default function CheckYourEmailPage({
  searchParams,
}: PageProps<"/check-your-email">) {
  return (
    <AuthPanel>
      <Suspense fallback={<Heading>Check Your Email</Heading>}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AuthPanel>
  );
}
