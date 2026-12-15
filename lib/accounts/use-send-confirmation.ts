import { useState } from "react";
import { authClient } from "@/lib/accounts/auth-client";
import { CONFIRM_LANDING } from "@/lib/accounts/rules";

const SAID = {
  sent: "Sent. It can take a minute to arrive.",
  limit: "That's enough for now. Try again in an hour.",
  failed: "It could not be sent. Try again in a moment.",
};

/**
 * Sends the confirmation email once more to whoever is signed in, and says
 * how it went. Without the email at hand it is asked for only then, and goes
 * nowhere but back to the server.
 */
export function useSendConfirmation(known?: string) {
  const [state, setState] = useState<"idle" | "busy" | keyof typeof SAID>(
    "idle",
  );

  async function send() {
    setState("busy");

    try {
      const email = known ?? (await authClient.getSession()).data?.user.email;
      if (!email) {
        setState("failed");
        return;
      }

      const { error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: CONFIRM_LANDING,
      });
      setState(!error ? "sent" : error.status === 429 ? "limit" : "failed");
    } catch {
      setState("failed");
    }
  }

  return {
    busy: state === "busy",
    said: state === "idle" || state === "busy" ? undefined : SAID[state],
    send,
  };
}
