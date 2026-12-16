"use client";

import { useState, type SubmitEvent } from "react";
import {
  UsernameField,
  useUsername,
} from "@/components/accounts/username-field";
import { Button } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { setUsername } from "@/lib/accounts/actions";
import { authClient } from "@/lib/accounts/auth-client";
import { USERNAME_TAKEN } from "@/lib/accounts/rules";
import { FAILED } from "@/lib/site/refused";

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
  const username = useUsername({ initial: suggestion });
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function pick(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.check() || busy) return;

    setBusy(true);
    setProblem(undefined);
    try {
      const refused = await setUsername(username.name);
      if (!refused) {
        // A page loaded anew, so that all of it knows the player's name.
        window.location.replace(next);
        return;
      }

      if (refused.error === USERNAME_TAKEN) {
        username.refuseTaken();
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
      <UsernameField username={username} />

      <FormProblem problem={problem} />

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
