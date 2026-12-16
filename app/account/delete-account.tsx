"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/ui/confirm-delete";
import { Dialog } from "@/components/ui/dialog";
import { deleteAccount } from "@/lib/accounts/actions";
import { track } from "@/lib/site/analytics";

type DeleteAccountProps = {
  /** The username as its owner typed it: the word that confirms. */
  name: string;
  /** What goes with the account, in words: "your 3 strategies and your votes". */
  takes: string;
};

/** Delete Account on the account page, behind a dialog that asks for the username. */
export function DeleteAccount({ name, takes }: DeleteAccountProps) {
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
        <ConfirmDelete
          name={name}
          field={{
            label: "Username",
            name: "confirm-username",
            autoCapitalize: "none",
          }}
          mismatch="That is not your username."
          action={deleteAccount}
          onGone={() => {
            track("account_deleted", {});
            // The site loaded anew, so that nothing on it still shows the
            // account, and with no way back to this page.
            window.location.replace("/");
          }}
          onCancel={() => setOpen(false)}
        >
          {takes[0].toUpperCase() + takes.slice(1)} go with it.
        </ConfirmDelete>
      </Dialog>
    </>
  );
}
