"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { TextField } from "@/components/ui/text-field";
import { authClient } from "@/lib/accounts/auth-client";
import { EMAILS_ASKED_OUT, RESET_LINK } from "@/lib/accounts/rules";
import { FAILED } from "@/lib/site/refused";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));

    setBusy(true);
    setProblem(undefined);

    try {
      const { error } = await authClient.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      });

      // The same answer whether or not the email has an account. Only a
      // limit on asking, or no answer at all, says something else.
      if (error?.status === 429) {
        setProblem(EMAILS_ASKED_OUT);
      } else if (error && error.status >= 500) {
        setProblem(FAILED);
      } else {
        setSent(true);
      }
    } catch {
      setProblem(FAILED);
    }

    setBusy(false);
  }

  if (sent) {
    return (
      <div className="mt-6">
        <p role="status" className="text-xl text-text">
          If that email has an account, a link is on its way.
        </p>
        <p className="mt-3 text-lg text-text-dim">
          It works for {RESET_LINK.words}, and only once.
        </p>
        <p className="mt-6">
          <Link
            href="/sign-in"
            className="text-base text-sky underline-offset-4 hover:underline"
          >
            Back to Sign In
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p className="text-lg">
        Enter the email you signed up with, and we will send a link to set a new
        password.
      </p>
      <form method="post" onSubmit={send} className="mt-4 space-y-4">
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />

        <FormProblem problem={problem} />

        <div className="flex items-center justify-between gap-4">
          <Link
            href="/sign-in"
            className="text-base text-sky underline-offset-4 hover:underline"
          >
            Back to Sign In
          </Link>
          <Button kind="main" type="submit" disabled={busy} className="px-8">
            Send Link
          </Button>
        </div>
      </form>
    </div>
  );
}
