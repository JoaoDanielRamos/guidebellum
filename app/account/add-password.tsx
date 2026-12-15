"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { addPassword } from "@/lib/accounts/actions";
import { FAILED } from "@/lib/accounts/auth-client";
import {
  PASSWORD_MIN,
  passwordProblem,
  passwordsProblem,
} from "@/lib/accounts/rules";
import { ChangePassword } from "./change-password";

type FormProps = { onDone: () => void; onCancel: () => void };

function Form({ onDone, onCancel }: FormProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();

  const short = passwordProblem(password);
  const pair = passwordsProblem(password, confirm);
  const passwordError = tried ? short : undefined;
  const confirmError =
    !short && pair && (tried || (confirmLeft && confirm !== ""))
      ? pair
      : undefined;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    setFailed(undefined);
    if (busy || pair) return;

    setBusy(true);
    try {
      const refused = await addPassword(password, confirm);
      if (!refused) {
        onDone();
        return;
      }
      setFailed(refused.error);
    } catch {
      setFailed(FAILED);
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} className="mt-4 space-y-4">
      <TextField
        label="Password"
        name="new-password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={passwordError}
        hint={
          passwordError ? undefined : `At least ${PASSWORD_MIN} characters.`
        }
      />
      <TextField
        label="Confirm Password"
        name="confirm-password"
        type="password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(event) => setConfirm(event.target.value)}
        onBlur={() => setConfirmLeft(true)}
        error={confirmError}
      />

      <p role="alert" className="text-base text-red-300">
        {failed}
      </p>

      <div className="flex justify-end gap-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button kind="main" type="submit" disabled={busy}>
          Add Password
        </Button>
      </div>
    </form>
  );
}

/**
 * The button of the email row. With a password it is Change Password.
 * Without one it is Add a Password, for an account that is signed in to
 * through a service only: the password typed twice, and after it the
 * account's email and that password are a way in as well.
 */
export function PasswordButton({ has }: { has: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  // The page is drawn again as soon as the password is set, and by then the
  // account has one. The dialog stays until it has said so.
  if (has && !open) return <ChangePassword />;

  function close() {
    setOpen(false);
    // Drawn again in case it was not, so the row offers Change Password.
    if (done) router.refresh();
  }

  return (
    <>
      <Button
        kind="secondary"
        onClick={() => {
          setDone(false);
          setOpen(true);
        }}
      >
        Add a Password
      </Button>

      <Dialog
        title={done ? "Password Added" : "Add a Password"}
        open={open}
        onClose={close}
      >
        {done ? (
          <>
            <p role="status" className="mt-2 text-lg">
              Your password is set. You can now sign in with your email and that
              password too.
            </p>
            <div className="mt-6 flex justify-end">
              <Button kind="main" onClick={close}>
                Done
              </Button>
            </div>
          </>
        ) : (
          <Form onDone={() => setDone(true)} onCancel={() => setOpen(false)} />
        )}
      </Dialog>
    </>
  );
}
