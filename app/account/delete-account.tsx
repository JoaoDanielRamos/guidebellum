"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { Dialog } from "@/components/ui/dialog";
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
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string>();

  async function remove(typed: string) {
    setBusy(true);
    setRefused(undefined);
    try {
      const answer = await deleteAccount(typed);
      if (answer) {
        setRefused(answer.error);
        setBusy(false);
        return;
      }
    } catch {
      setRefused(FAILED);
      setBusy(false);
      return;
    }

    track("account_deleted", {});
    // The site loaded anew, so that nothing on it still shows the account,
    // and with no way back to this page.
    window.location.replace("/");
  }

  return (
    <ConfirmDelete
      name={name}
      field={{
        label: "Username",
        name: "confirm-username",
        autoCapitalize: "none",
      }}
      mismatch="That is not your username."
      refused={refused}
      busy={busy}
      onType={() => setRefused(undefined)}
      onConfirm={remove}
      onCancel={onCancel}
    >
      {takes[0].toUpperCase() + takes.slice(1)} go with it.
    </ConfirmDelete>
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
