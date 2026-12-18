import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { HINT_COOKIE } from "@/lib/accounts/rules";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Guidebellum keeps about a visit and about an account, who else handles it, and how to have it deleted.",
};

const LINK =
  "text-sky underline decoration-sky/40 underline-offset-4 transition-colors hover:decoration-sky";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 space-y-3">
      <h2 className="font-display text-lg leading-tight text-white">{title}</h2>
      {children}
    </section>
  );
}

/**
 * What the site keeps, in plain words. It has to stay true: a change to what
 * an account holds, to a cookie or to who handles the data changes this page.
 */
export default function PrivacyPage() {
  return (
    <div className="max-w-prose text-xl text-pretty text-text">
      <h1 className="font-display text-2xl text-white sm:text-3xl">Privacy</h1>
      <p className="mt-3">
        All of Guidebellum can be read without an account, and a visitor who
        never signs in is asked for nothing and gets no cookie. An account is
        only for publishing strategies and voting on them. This page says what
        the site keeps in each case, who else handles it, and how to have it
        deleted.
      </p>

      <Section title="Every Visit">
        <p>
          The site counts its visits with{" "}
          <a
            href="https://posthog.com"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            PostHog
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          : which pages are opened, which country and which site a visitor came
          from, and what is done with the filters, the lab and the planner. It
          sets no cookie and keeps nothing in the browser to do it, so a visitor
          who comes back the next day is counted as a new one. The screen is
          never recorded. Signing in changes none of this, because the count is
          never told who you are.
        </p>
        <p>
          Four things are kept in your own browser: the board you are working on
          in the planner and the title and description you are writing for it,
          so that they are still there when you come back, whether you hid the
          description, and whether you turned the sound on.
        </p>
      </Section>

      <Section title="An Account">
        <p>With an account, the site keeps:</p>
        <ul className="list-disc space-y-2 pl-6 marker:text-sky">
          <li>Your username. Everyone sees it beside your strategies.</li>
          <li>
            Your email address. It is never shown on the site, and is used only
            to confirm the account, to reset a password and to answer a message
            you send.
          </li>
          <li>
            Your password, if you set one, only in a scrambled form that cannot
            be turned back into the password.
          </li>
          <li>
            Which ways of signing in are linked to the account: a password,
            Discord or Google. From Discord and Google the site takes your email
            address and your name there, the name only to suggest a username,
            and it keeps no picture.
          </li>
          <li>
            The handles you add under Socials, if any. Everyone sees them under
            your name, with links to those sites.
          </li>
          <li>The strategies you publish and the votes you cast.</li>
          <li>
            A record of each sign-in: when it was, and the IP address and the
            browser it came from.
          </li>
          <li>
            A count of recent requests to sign in, sign up or reset a password
            from an IP address, which slows down the guessing of passwords.
          </li>
        </ul>
      </Section>

      <Section title="Cookies">
        <p>
          Signing in sets cookies, and nothing else on the site does. Some keep
          you signed in, for a week at a time. One, named{" "}
          <code className="text-[0.85em] text-ice">{HINT_COOKIE}</code>, says
          only that this browser is signed in, so that the site asks for an
          account where there is one and not on every visit. Signing in through
          Discord or Google sets one more for the few minutes of the trip there
          and back. Signing out removes them.
        </p>
      </Section>

      <Section title="Who Else Handles It">
        <p>
          Nothing is sold, and nothing is shared for advertising. The site shows
          no ads.
        </p>
        <p>
          Four companies do work for the site and handle what that work needs.
          Vercel serves the pages. Supabase holds the database. Resend delivers
          the emails: confirm your address, reset your password, your account
          was deleted. PostHog holds the visit counts. They keep it in the
          United States.
        </p>
        <p>
          If you sign in with Discord or Google, that service knows you signed
          in here.
        </p>
      </Section>

      <Section title="Deleting It">
        <p>
          Delete your account on your Account page and everything it holds goes
          with it: its strategies, its votes, its sign-in records and the ways
          of signing in linked to it. One last email confirms it. A copy another
          player made of one of your strategies is theirs, and stays.
        </p>
      </Section>

      <Section title="Messages">
        <p>
          A message sent through the contact box is kept, with the email address
          to answer it at, until it has been answered.
        </p>
      </Section>

      <Section title="Questions">
        <p>
          The{" "}
          <Link href="/contact" className={LINK}>
            contact box
          </Link>{" "}
          is the way to reach the site, about this page or about anything else.
        </p>
      </Section>

      <p className="mt-8 text-base text-text-dim">
        Last changed on 9 December 2026.
      </p>
    </div>
  );
}
