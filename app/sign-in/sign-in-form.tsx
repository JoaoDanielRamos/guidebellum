"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import { ServiceButtons } from "@/components/accounts/service-buttons";
import { Button } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { TextField } from "@/components/ui/text-field";
import { authClient, TOO_MANY } from "@/lib/accounts/auth-client";
import {
  safeNext,
  serviceProblem,
  withNext,
  type Service,
} from "@/lib/accounts/rules";
import { track } from "@/lib/site/analytics";
import { FAILED } from "@/lib/site/refused";
import { useQuery } from "@/lib/site/use-query";

type SignInFormProps = {
  /** The services this deployment can sign a player in through. */
  services: readonly Service[];
};

export function SignInForm({ services }: SignInFormProps) {
  const query = useQuery();
  const next = safeNext(query.get("next"));
  // A trip to a service that ended back here says why in the address.
  const failed = query.get("error");
  const tripProblem = failed
    ? serviceProblem(failed, query.get("tried"))
    : undefined;
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function signIn(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    setBusy(true);
    setProblem(undefined);

    try {
      const { error } = await authClient.signIn.email({
        email: String(form.get("email")),
        password: String(form.get("password")),
      });

      if (!error) {
        track("account_signed_in", { method: "email" });
        // A page loaded anew, so that all of it knows who is signed in.
        window.location.assign(next);
        return;
      }

      // The same words for a wrong email and a wrong password, so the form
      // does not tell which emails have accounts.
      setProblem(
        error.status === 429
          ? TOO_MANY
          : error.status < 500
            ? "Wrong email or password."
            : FAILED,
      );
    } catch {
      setProblem(FAILED);
    }

    setBusy(false);
  }

  return (
    <ServiceButtons
      services={services}
      next={next}
      notice={tripProblem}
      onProblem={setProblem}
    >
      {/* Posted, so that a form sent before the page is ready puts nothing in the address. */}
      <form method="post" onSubmit={signIn} className="space-y-4">
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />

        <FormProblem problem={problem} />

        <div className="flex items-center justify-between gap-4">
          <Link
            href="/forgot-password"
            className="text-base text-sky underline-offset-4 hover:underline"
          >
            Forgot your password?
          </Link>
          <Button kind="main" type="submit" disabled={busy} className="px-8">
            Sign In
          </Button>
        </div>
      </form>

      <p className="mt-5 text-center text-lg">
        New here?{" "}
        <Link
          href={withNext("/sign-up", next)}
          className="text-sky underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </ServiceButtons>
  );
}
