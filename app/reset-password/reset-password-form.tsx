"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import {
  NewPasswordFields,
  useNewPassword,
} from "@/components/accounts/new-password";
import { Button, buttonStyles } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { authClient, TOO_MANY } from "@/lib/accounts/auth-client";
import { LEAKED_CODE, RESET_LINK } from "@/lib/accounts/rules";
import { FAILED } from "@/lib/site/refused";
import { useQuery } from "@/lib/site/use-query";

/** The token the emailed link carries. Only the browser has the address. */
function tokenInAddress(): string | null {
  return typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("token");
}

export function ResetPasswordForm() {
  // The link was used up or ran out, and the address says so.
  const refused = useQuery().has("error");
  const [token] = useState(tokenInAddress);

  const password = useNewPassword();
  const [state, setState] = useState<"form" | "busy" | "done" | "dead">("form");
  const [problem, setProblem] = useState<string>();

  // Once read, the token leaves the address, so it stays out of the
  // browser's history and of anything that notes which page is open.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("token")) return;

    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  async function change(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!password.check()) return;
    if (!token) {
      setState("dead");
      return;
    }

    setState("busy");
    setProblem(undefined);

    try {
      const { error } = await authClient.resetPassword({
        newPassword: password.value,
        token,
      });

      if (!error) {
        setState("done");
        return;
      }
      // The link is not used up by a refused password.
      if (error.code === LEAKED_CODE) {
        password.refuseLeaked();
        setState("form");
        return;
      }
      if (error.status === 429 || error.status >= 500) {
        setProblem(error.status === 429 ? TOO_MANY : FAILED);
        setState("form");
        return;
      }
      setState("dead");
    } catch {
      setProblem(FAILED);
      setState("form");
    }
  }

  if (state === "done") {
    return (
      <div className="mt-6">
        <p role="status" className="text-xl text-text">
          Your password is changed. You are signed out everywhere, so sign in
          with the new one.
        </p>
        <p className="mt-6">
          <Link href="/sign-in" className={buttonStyles("main")}>
            Sign In
          </Link>
        </p>
      </div>
    );
  }

  if (state === "dead" || refused) {
    return (
      <div className="mt-6">
        <p role="alert" className="text-xl text-text">
          This link no longer works. A link works for {RESET_LINK.words}, and
          only once.
        </p>
        <p className="mt-6">
          <Link href="/forgot-password" className={buttonStyles("main")}>
            Ask for a New Link
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={change} className="mt-6 space-y-4">
      <NewPasswordFields
        password={password}
        first={{ label: "New Password", name: "password" }}
        second={{ label: "Confirm Password", name: "confirm" }}
      />

      <FormProblem problem={problem} />

      <div className="flex justify-end pt-1">
        <Button
          kind="main"
          type="submit"
          disabled={state === "busy"}
          className="px-8"
        >
          Set Password
        </Button>
      </div>
    </form>
  );
}
