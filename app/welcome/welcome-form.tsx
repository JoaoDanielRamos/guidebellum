"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { setUsername } from "@/lib/accounts/actions";
import { authClient, FAILED } from "@/lib/accounts/auth-client";
import {
  USERNAME,
  USERNAME_HOLD_DAYS,
  USERNAME_TAKEN,
  usernameProblem,
} from "@/lib/accounts/rules";

/** How long typing has to rest before a name is asked about. */
const REST = 400;

type WelcomeFormProps = {
  /** Where the player was going when they signed in. */
  next: string;
  /** The name they have at the service, when it would do here and is free. */
  suggestion?: string;
};

/**
 * The one field a player who came in through a service has to fill in: the
 * username they go by here. Cancel signs them out, and the account waits
 * without a name until they come back.
 */
export function WelcomeForm({ next, suggestion = "" }: WelcomeFormProps) {
  const [name, setName] = useState(suggestion);
  const [nameLeft, setNameLeft] = useState(false);
  /** What the server last said about a name, kept with the name it was about. */
  const [answer, setAnswer] = useState<{ name: string; free: boolean }>();
  const [tried, setTried] = useState(false);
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
        // The server checks again when the name is set.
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

  async function pick(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    if (busy || usernameProblem(name) || known?.free === false) return;

    setBusy(true);
    setProblem(undefined);
    try {
      const refused = await setUsername(name);
      if (!refused) {
        // A page loaded anew, so that all of it knows the player's name.
        window.location.replace(next);
        return;
      }

      if (refused.error === USERNAME_TAKEN) {
        setAnswer({ name: name.toLowerCase(), free: false });
      } else {
        setProblem(refused.error);
      }
    } catch {
      setProblem(FAILED);
    }
    setBusy(false);
  }

  async function cancel() {
    setBusy(true);
    try {
      await authClient.signOut();
    } catch {
      // The home page finds out who is still signed in.
    }
    window.location.replace("/");
  }

  return (
    <form method="post" onSubmit={pick} className="mt-6 space-y-4">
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

      {problem && (
        <p role="alert" className="text-base text-red-300">
          {problem}
        </p>
      )}

      <div className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={cancel}
          disabled={busy}
          className="text-base text-text-dim hover:text-white disabled:opacity-50"
        >
          Cancel and sign out
        </button>
        <Button kind="main" type="submit" disabled={busy} className="px-8">
          Continue
        </Button>
      </div>
    </form>
  );
}
