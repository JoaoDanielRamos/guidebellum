"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useState, type ReactNode, type SubmitEvent } from "react";
import { Button, buttonStyles } from "@/components/button";
import { Frame, frameStyles } from "@/components/frame";
import { TextArea } from "@/components/text-area";
import { TextField } from "@/components/text-field";
import { isPlaceholderEmail, maskEmail, withNext } from "@/lib/account-rules";
import { track } from "@/lib/analytics";
import { authClient, FAILED } from "@/lib/auth-client";
import { MESSAGE_MAX, type Topic } from "@/lib/contact-rules";
import { useSignedInHint } from "@/lib/signed-in-hint";
import { lengthOf } from "@/lib/strategy-rules";
import { sendContactMessage } from "./actions";

const CHOICES: [Topic, string][] = [
  ["verified", "Ask for the Verified badge"],
  ["other", "Something else"],
];

const SIGN_IN = withNext("/sign-in", "/contact?topic=verified");

type AccountEmailProps = {
  /**
   * Drawn with the address of the signed-in player's account, with nothing
   * where there is none to answer at, and with `undefined` while it is not
   * known yet.
   */
  children: (email: string | null | undefined) => ReactNode;
};

function AskedEmail({ children }: AccountEmailProps) {
  const { data, isPending } = authClient.useSession();
  if (isPending) return children(undefined);

  const email = data?.user.email;
  // A Steam account has no address of its own.
  return children(email && !isPlaceholderEmail(email) ? email : null);
}

/**
 * The address a signed-in player is answered at, for what is drawn with it.
 * Who is signed in is asked only of a browser that says somebody is.
 */
function AccountEmail({ children }: AccountEmailProps) {
  return useSignedInHint() ? (
    <AskedEmail>{children}</AskedEmail>
  ) : (
    children(null)
  );
}

type ContactFormProps = {
  /** The topic the address asks for, which is picked until another is. */
  asked: Topic;
};

/**
 * The contact box: what the message is about, the message, and where the
 * answer goes. Asking for the badge needs an account to give it to, so a
 * visitor who is not signed in is sent to sign in first.
 */
export function ContactForm({ asked }: ContactFormProps) {
  const about = useId();
  const signedIn = useSignedInHint();
  const [picked, setPicked] = useState<Topic>();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{
    error: string;
    field?: "email" | "body";
  }>();
  /** Where the answer will come, once the message is in. */
  const [sentTo, setSentTo] = useState<string>();
  const topic = picked ?? asked;

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const typed = new FormData(event.currentTarget);
    setBusy(true);
    setProblem(undefined);

    try {
      const answer = await sendContactMessage({
        topic,
        body,
        email: String(typed.get("email") ?? ""),
        website: String(typed.get("website") ?? ""),
      });

      if ("error" in answer) {
        setProblem(answer);
      } else {
        track("contact_sent", { topic, signed_in: signedIn });
        setSentTo(answer.to);
      }
    } catch {
      setProblem({ error: FAILED });
    }

    setBusy(false);
  }

  if (sentTo !== undefined) {
    return (
      <Frame className="mt-6 p-6">
        <p role="status" className="font-display text-xl text-white">
          Thanks, your message is in.
        </p>
        <p className="mt-2 text-lg">
          The answer will come to{" "}
          <span className="ph-no-capture">{sentTo}</span>. Asking for the badge?
          Have something ready that shows it&apos;s you, like the channel or the
          profile players know you by.
        </p>
        <div className="mt-5">
          <Link href="/strategies" className={buttonStyles("secondary")}>
            Back to Strategies
          </Link>
        </div>
      </Frame>
    );
  }

  return (
    <Frame className="mt-6 p-6">
      <p id={about} className="text-base text-text">
        What is it about?
      </p>
      <div
        role="group"
        aria-labelledby={about}
        className="mt-2 grid gap-2 sm:grid-cols-2"
      >
        {CHOICES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={topic === value}
            onClick={() => {
              setPicked(value);
              setProblem(undefined);
            }}
            className={`${frameStyles({
              shape: "button",
              tone: topic === value ? "picked" : "raised",
            })} px-4 py-3 text-left text-lg transition-colors ${
              topic === value
                ? "text-white"
                : "text-sky hover:text-white hover:before:bg-edge-bright"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {topic === "verified" && (
        <p className="mt-4 text-lg text-text-dim">
          The Verified badge shows players that an account belongs to someone
          known in the community: a pro, a caster, a content creator. Tell us
          who you are and where players know you from.
        </p>
      )}

      {topic === "verified" && !signedIn ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-edge/50 pt-4">
          <p className="text-lg">
            Sign in first, so we know which account it&apos;s for.
          </p>
          <Link
            href={SIGN_IN}
            prefetch={false}
            className={buttonStyles("main")}
          >
            Sign In
          </Link>
        </div>
      ) : (
        <form method="post" onSubmit={send} className="mt-4 space-y-4">
          <AccountEmail>
            {(email) =>
              email === null && (
                <TextField
                  label="Your email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  hint="Only to answer you. Never shown, never shared."
                  error={problem?.field === "email" ? problem.error : undefined}
                  required
                />
              )
            }
          </AccountEmail>
          <TextArea
            label="Message"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={
              topic === "other"
                ? "A mistake in the guide, an idea, a question…"
                : undefined
            }
            counter={{ value: lengthOf(body), max: MESSAGE_MAX }}
            error={problem?.field === "body" ? problem.error : undefined}
            required
          />
          {/* No person sees or reaches this field. A program that fills in
              every field it finds gives itself away by it. */}
          <div aria-hidden="true" className="absolute -left-[9999px]">
            <label>
              Website
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
              />
            </label>
          </div>
          <AccountEmail>
            {(email) =>
              email && (
                <p className="text-base text-text-dim">
                  The answer goes to{" "}
                  <span className="ph-no-capture text-white">
                    {maskEmail(email)}
                  </span>
                  , the email on your account.
                </p>
              )
            }
          </AccountEmail>

          {problem && !problem.field && (
            <p role="alert" className="text-base text-red-300">
              {problem.error}
            </p>
          )}

          <div className="flex justify-end">
            <Button kind="main" type="submit" disabled={busy} className="px-8">
              Send
            </Button>
          </div>
        </form>
      )}

      {topic === "other" && !signedIn && (
        <p className="mt-4 border-t border-edge/50 pt-3 text-base text-text-dim">
          Asking for the Verified badge?{" "}
          <Link
            href={SIGN_IN}
            prefetch={false}
            className="text-sky underline underline-offset-4 hover:text-white"
          >
            Sign in
          </Link>{" "}
          first, so we know which account it&apos;s for.
        </p>
      )}
    </Frame>
  );
}

/** The contact box with the topic that the address asks for picked. */
export function ContactFormByAddress() {
  const asked = useSearchParams().get("topic");

  return <ContactForm asked={asked === "verified" ? "verified" : "other"} />;
}
