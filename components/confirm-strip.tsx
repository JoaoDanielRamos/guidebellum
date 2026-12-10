"use client";

import { isPlaceholderEmail, maskEmail } from "@/lib/account-rules";
import { authClient } from "@/lib/auth-client";
import { useSignedInHint } from "@/lib/signed-in-hint";
import { useSendConfirmation } from "@/lib/use-send-confirmation";

function Strip({ email }: { email: string }) {
  const { busy, said, send } = useSendConfirmation(email);

  return (
    <div className="border-b border-edge/60 bg-signal-deep/40">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-base text-sky sm:px-6">
        <span>
          Confirm your email to publish strategies and vote. We sent a link to{" "}
          <span className="text-white">{maskEmail(email)}</span>.
        </span>
        <button
          type="button"
          onClick={send}
          disabled={busy}
          className="text-white underline underline-offset-4 disabled:opacity-50"
        >
          Send It Again
        </button>
        <span role="status">{said}</span>
      </div>
    </div>
  );
}

function ForWhoeverIsSignedIn() {
  const { data } = authClient.useSession();
  if (!data) return null;

  const { email, emailVerified } = data.user;
  // An account from Steam has no email to confirm.
  if (emailVerified || isPlaceholderEmail(email)) return null;

  return <Strip email={email} />;
}

/**
 * A thin strip under the header for an account whose email is not confirmed
 * yet: why publishing and voting are off, and a way to get the link again.
 */
export function ConfirmStrip() {
  return useSignedInHint() ? <ForWhoeverIsSignedIn /> : null;
}
