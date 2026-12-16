"use client";

import { Button } from "@/components/ui/button";
import { useSendConfirmation } from "@/lib/accounts/use-send-confirmation";

/** Sends the confirmation email once more to whoever is signed in. */
export function SendAgain() {
  const { busy, said, send } = useSendConfirmation();

  return (
    <div>
      <Button kind="secondary" onClick={send} disabled={busy}>
        Send It Again
      </Button>
      <p role="status" className="mt-2 text-base text-text-dim">
        {said}
      </p>
    </div>
  );
}
