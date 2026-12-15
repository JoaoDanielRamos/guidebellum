"use client";

import { useState, type SubmitEvent } from "react";
import {
  UsernameField,
  useUsername,
} from "@/components/accounts/username-field";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormProblem } from "@/components/ui/form-problem";
import { changeUsername } from "@/lib/accounts/actions";
import { FAILED } from "@/lib/accounts/auth-client";
import { USERNAME_HOLD_DAYS, USERNAME_TAKEN } from "@/lib/accounts/rules";

type FormProps = {
  /** The username the player has, as they typed it. */
  current: string;
  onCancel: () => void;
};

function Form({ current, onCancel }: FormProps) {
  const username = useUsername({ current });
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function change(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.check() || busy) return;

    setBusy(true);
    setProblem(undefined);
    try {
      const refused = await changeUsername(username.name);
      if (!refused) {
        // A page loaded anew, so that all of it knows the player's name.
        window.location.reload();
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

  return (
    <form method="post" onSubmit={change} className="mt-4 space-y-4">
      <p className="text-lg">
        Your strategies and your player page take the new name. Links to your
        old player page stop working, and the old name is free for anyone to
        take. The new name stays for {USERNAME_HOLD_DAYS} days.
      </p>

      <UsernameField username={username} changing />

      <FormProblem problem={problem} keepsPlace />

      <div className="flex justify-end gap-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button kind="main" type="submit" disabled={busy}>
          Change Username
        </Button>
      </div>
    </form>
  );
}

/**
 * Change Username on the account page: one field for the new name, checked
 * as it is typed. The page is loaded anew once the name is changed.
 */
export function ChangeUsername({ current }: { current: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button kind="secondary" onClick={() => setOpen(true)}>
        Change Username
      </Button>

      <Dialog
        title="Change Username"
        open={open}
        onClose={() => setOpen(false)}
      >
        {open && <Form current={current} onCancel={() => setOpen(false)} />}
      </Dialog>
    </>
  );
}
