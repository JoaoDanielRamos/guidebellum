"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { ProviderButtons } from "@/components/accounts/provider-button";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { authClient, FAILED, TOO_MANY } from "@/lib/accounts/auth-client";
import {
  CONFIRM_LANDING,
  LEAKED_CODE,
  PASSWORD_LEAKED,
  PASSWORD_MIN,
  passwordProblem,
  passwordsProblem,
  safeNext,
  USERNAME,
  USERNAME_HOLD_DAYS,
  USERNAME_TAKEN,
  usernameProblem,
  withNext,
  type Service,
} from "@/lib/accounts/rules";
import { track } from "@/lib/site/analytics";
import { useQuery } from "@/lib/site/use-query";

/** How long typing has to rest before a name is asked about. */
const REST = 400;

type SignUpFormProps = {
  /** The services this deployment can sign a player up through. */
  providers: readonly Service[];
};

export function SignUpForm({ providers }: SignUpFormProps) {
  const next = safeNext(useQuery().get("next"));

  const [name, setName] = useState("");
  const [nameLeft, setNameLeft] = useState(false);
  /** What the server last said about a name, kept with the name it was about. */
  const [answer, setAnswer] = useState<{ name: string; free: boolean }>();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [tried, setTried] = useState(false);
  // A password the server refused as leaked, to say so while it is typed.
  const [leaked, setLeaked] = useState<string>();
  const [emailProblem, setEmailProblem] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (usernameProblem(name)) return;

    let stale = false;
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await authClient.isUsernameAvailable({
          username: name,
        });
        if (data && !stale) {
          setAnswer({ name: name.toLowerCase(), free: data.available });
        }
      } catch {
        // The server checks again when the account is made.
      }
    }, REST);

    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [name]);

  const rule = name === "" ? undefined : usernameProblem(name);
  // A name still being typed is not yet too short.
  const typing = name.length < USERNAME.min && !nameLeft && !tried;
  const known = answer?.name === name.toLowerCase() ? answer : undefined;
  const nameError = typing
    ? undefined
    : (rule ?? (known?.free === false ? USERNAME_TAKEN : undefined));
  const nameOk = !rule && known?.free ? `${name} is available.` : undefined;

  const short = passwordProblem(password);
  const pair = passwordsProblem(password, confirm);
  const passwordError = tried
    ? (short ?? (password === leaked ? PASSWORD_LEAKED : undefined))
    : undefined;
  const confirmError =
    !short && pair && (tried || (confirmLeft && confirm !== ""))
      ? pair
      : undefined;

  async function create(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));

    setTried(true);
    if (usernameProblem(name) || pair || known?.free === false) return;

    setBusy(true);
    setProblem(undefined);
    setEmailProblem(undefined);

    try {
      const { error } = await authClient.signUp.email({
        email,
        password,
        name,
        username: name,
        callbackURL: CONFIRM_LANDING,
      });

      if (!error) {
        track("account_signed_up", { method: "email" });
        window.location.assign(withNext("/check-your-email", next));
        return;
      }

      if (error.code === "USERNAME_IS_ALREADY_TAKEN") {
        setAnswer({ name: name.toLowerCase(), free: false });
      } else if (error.code?.startsWith("USER_ALREADY_EXISTS")) {
        setEmailProblem("That email already has an account.");
      } else if (error.code === "INVALID_EMAIL") {
        setEmailProblem("That is not an email address.");
      } else if (error.code === LEAKED_CODE) {
        setLeaked(password);
      } else {
        setProblem(error.status === 429 ? TOO_MANY : FAILED);
      }
    } catch {
      setProblem(FAILED);
    }

    setBusy(false);
  }

  return (
    <ProviderButtons
      providers={providers}
      next={next}
      verb="Sign up with"
      onProblem={setProblem}
    >
      {/* Posted, so that a form sent before the page is ready puts nothing in the address. */}
      <form method="post" onSubmit={create} className="space-y-4">
        <TextField
          label="Username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => setNameLeft(true)}
          error={nameError}
          ok={nameOk}
          hint={`${USERNAME.min} to ${USERNAME.max} letters, numbers, _ or -. It can be changed after ${USERNAME_HOLD_DAYS} days.`}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          onChange={() => setEmailProblem(undefined)}
          error={emailProblem}
        />
        <TextField
          label="Password"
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
    </ProviderButtons>
  );
}
