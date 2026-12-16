"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { deleteAccount } from "@/lib/accounts/actions";
import { FAILED } from "@/lib/accounts/auth-client";
import { track } from "@/lib/site/analytics";

type DeleteAccountProps = {
  /** The username as its owner typed it: the word that confirms. */
  name: string;
  /** What goes with the account, in words: "your 3 strategies and your votes". */
  takes: string;
};

function Form({
  name,
  takes,
  onCancel,
}: DeleteAccountProps & { onCancel: () => void }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (typed.trim() !== name) {
      setError("That is not your username.");
      return;
    }

    setBusy(true);
    setError(undefined);
    try {
      const refused = await deleteAccount(typed);
      if (refused) {
        setError(refused.error);
        setBusy(false);
        return;
      }
    } catch {
      setError(FAILED);
      setBusy(false);
      return;
    }

    track("account_deleted", {});
    // The site loaded anew, so that nothing on it still shows the account,
    // and with no way back to this page.
    window.location.replace("/");
  }

  return (
    <form method="post" onSubmit={submit}>
      <p className="mt-2 text-lg">
        {takes[0].toUpperCase() + takes.slice(1)} go with it. Type{" "}
        <span className="text-white">{name}</span> to confirm.
      </p>
      <div className="mt-4">
        <TextField
          label="Username"
          name="confirm-username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setError(undefined);
          }}
          error={error}
        />
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button kind="danger" type="submit" disabled={busy}>
          Delete Forever
        </Button>
      </div>
    </form>
  );
}

/** Delete Account on the account page, behind a dialog that asks for the username. */
export function DeleteAccount(props: DeleteAccountProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button kind="danger" onClick={() => setOpen(true)}>
        Delete Account
      </Button>

      <Dialog
        title="Delete Your Account?"
        tone="danger"
        open={open}
        onClose={() => setOpen(false)}
      >
        <Form {...props} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
