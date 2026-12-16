"use client";

import Link from "next/link";
import { useState, type SubmitEvent } from "react";
import {
  NewPasswordFields,
  useNewPassword,
} from "@/components/accounts/new-password";
import { ServiceButtons } from "@/components/accounts/service-buttons";
import {
  UsernameField,
  useUsername,
} from "@/components/accounts/username-field";
import { Button } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { TextField } from "@/components/ui/text-field";
import { authClient, TOO_MANY } from "@/lib/accounts/auth-client";
import {
  CONFIRM_LANDING,
  LEAKED_CODE,
  safeNext,
  withNext,
  type Service,
} from "@/lib/accounts/rules";
import { track } from "@/lib/site/analytics";
import { FAILED } from "@/lib/site/refused";
import { useQuery } from "@/lib/site/use-query";

type SignUpFormProps = {
  /** The services this deployment can sign a player up through. */
  services: readonly Service[];
};

export function SignUpForm({ services }: SignUpFormProps) {
  const next = safeNext(useQuery().get("next"));

  const username = useUsername();
  const password = useNewPassword();
  const [emailProblem, setEmailProblem] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));

    const nameWillDo = username.check();
    const passwordWillDo = password.check();
    if (!nameWillDo || !passwordWillDo) return;

    setBusy(true);
    setProblem(undefined);
    setEmailProblem(undefined);

    try {
      const { error } = await authClient.signUp.email({
        email,
        password: password.value,
        name: username.name,
        username: username.name,
        callbackURL: CONFIRM_LANDING,
      });

      if (!error) {
        track("account_signed_up", { method: "email" });
        window.location.assign(withNext("/check-your-email", next));
        return;
      }

      if (error.code === "USERNAME_IS_ALREADY_TAKEN") {
        username.refuseTaken();
      } else if (error.code?.startsWith("USER_ALREADY_EXISTS")) {
        setEmailProblem("That email already has an account.");
      } else if (error.code === "INVALID_EMAIL") {
        setEmailProblem("That is not an email address.");
      } else if (error.code === LEAKED_CODE) {
        password.refuseLeaked();
      } else {
        setProblem(error.status === 429 ? TOO_MANY : FAILED);
      }
    } catch {
      setProblem(FAILED);
    }

    setBusy(false);
  }

  return (
    <ServiceButtons
      services={services}
      next={next}
      verb="Sign up with"
      onProblem={setProblem}
    >
      {/* Posted, so that a form sent before the page is ready puts nothing in the address. */}
      <form method="post" onSubmit={create} className="space-y-4">
        <UsernameField username={username} />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          onChange={() => setEmailProblem(undefined)}
          error={emailProblem}
        />
        <NewPasswordFields
          password={password}
          first={{ label: "Password", name: "password" }}
          second={{ label: "Confirm Password", name: "confirm" }}
        />

        <FormProblem problem={problem} />

        <div className="flex justify-end pt-1">
          <Button kind="main" type="submit" disabled={busy} className="px-8">
            Create Account
          </Button>
        </div>
      </form>

      <p className="mt-5 text-center text-lg">
        Already have an account?{" "}
        <Link
          href={withNext("/sign-in", next)}
          className="text-sky underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </ServiceButtons>
  );
}
