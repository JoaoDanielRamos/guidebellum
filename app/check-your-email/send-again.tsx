"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { CONFIRM_LANDING } from "@/lib/account-rules";
import { authClient } from "@/lib/auth-client";

const SAID = {
  sent: "Sent. It can take a minute to arrive.",
  limit: "That's enough for now. Try again in an hour.",
  failed: "It could not be sent. Try again in a moment.",
};

/** Sends the confirmation email once more to whoever is signed in. */
export function SendAgain() {
  const [state, setState] = useState<"idle" | "busy" | keyof typeof SAID>(
    "idle",
  );

  async function send() {
    setState("busy");

    try {
      // The email is asked for only now, and goes nowhere but back to the server.
      const { data } = await authClient.getSession();
      if (!data) {
        setState("failed");
        return;
      }

      const { error } = await authClient.sendVerificationEmail({
        email: data.user.email,
        callbackURL: CONFIRM_LANDING,
      });
      setState(!error ? "sent" : error.status === 429 ? "limit" : "failed");
    } catch {
      setState("failed");
    }
  }

  return (
    <div>
      <Button kind="secondary" onClick={send} disabled={state === "busy"}>
        Send It Again
      </Button>
      <p role="status" className="mt-2 text-base text-text-dim">
        {state !== "idle" && state !== "busy" && SAID[state]}
      </p>
    </div>
  );
}
