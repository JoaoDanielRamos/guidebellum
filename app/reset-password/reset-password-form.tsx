"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { authClient, FAILED, TOO_MANY } from "@/lib/accounts/auth-client";
import {
  LEAKED_CODE,
  PASSWORD_LEAKED,
  PASSWORD_MIN,
  passwordProblem,
  passwordsProblem,
} from "@/lib/accounts/rules";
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

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [tried, setTried] = useState(false);
  // A password the server refused as leaked, to say so while it is typed.
  const [leaked, setLeaked] = useState<string>();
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

  const short = passwordProblem(password);
  const pair = passwordsProblem(password, confirm);
  const passwordError = tried
    ? (short ?? (password === leaked ? PASSWORD_LEAKED : undefined))
    : undefined;
  const confirmError =
    !short && pair && (tried || (confirmLeft && confirm !== ""))
      ? pair
      : undefined;

  async function change(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setTried(true);
    if (pair) return;
    if (!token) {
      setState("dead");
      return;
    }

    setState("busy");
    setProblem(undefined);

    try {
      const { error } = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (!error) {
        setState("done");
        return;
      }
      // The link is not used up by a refused password.
      if (error.code === LEAKED_CODE) {
        setLeaked(password);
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
          This link no longer works. A link works for an hour, and only once.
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
      <TextField
        label="New Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={passwordError}
        // The error says the same words.
        hint={
          passwordError ? undefined : `At least ${PASSWORD_MIN} characters.`
        }
      />
      <TextField
        label="Confirm Password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(event) => setConfirm(event.target.value)}
        onBlur={() => setConfirmLeft(true)}
        error={confirmError}
      />

      {problem && (
        <p role="alert" className="text-base text-red-300">
          {problem}
        </p>
      )}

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
