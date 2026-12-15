"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { authClient, FAILED, TOO_MANY } from "@/lib/accounts/auth-client";
import {
  LEAKED_CODE,
  PASSWORD_LEAKED,
  PASSWORD_MIN,
  passwordProblem,
  passwordsProblem,
} from "@/lib/accounts/rules";

type FormProps = { onDone: () => void; onCancel: () => void };

function Form({ onDone, onCancel }: FormProps) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [tried, setTried] = useState(false);
  // A password the server refused as leaked, to say so while it is typed.
  const [leaked, setLeaked] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [failed, setFailed] = useState<string>();

  const short = passwordProblem(password);
  const pair = passwordsProblem(password, confirm);
  const passwordError = tried
    ? (short ?? (password === leaked ? PASSWORD_LEAKED : undefined))
    : undefined;
  const confirmError =
    !short && pair && (tried || (confirmLeft && confirm !== ""))
      ? pair
      : undefined;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    setFailed(undefined);
    if (busy || current === "" || pair) return;

    setBusy(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: current,
        newPassword: password,
        // A new password ends every other sign-in of the account.
        revokeOtherSessions: true,
      });

      if (!error) {
        onDone();
        return;
      }

      if (error.code === "INVALID_PASSWORD") setWrong(true);
      else if (error.code === LEAKED_CODE) setLeaked(password);
      else setFailed(error.status === 429 ? TOO_MANY : FAILED);
    } catch {
      setFailed(FAILED);
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} className="mt-4 space-y-4">
      <TextField
        label="Current Password"
        name="current-password"
        type="password"
        autoComplete="current-password"
        required
        value={current}
        onChange={(event) => {
          setCurrent(event.target.value);
          setWrong(false);
        }}
        error={wrong ? "That is not your current password." : undefined}
      />
      <TextField
        label="New Password"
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
        label="Confirm New Password"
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
          Change Password
        </Button>
      </div>
    </form>
  );
}

/**
 * Change Password on the account page: the current password, then the new
 * one twice. It goes through the sign-in endpoint, which counts the tries.
 */
export function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <>
      <Button
        kind="secondary"
        onClick={() => {
          setDone(false);
          setOpen(true);
        }}
      >
        Change Password
      </Button>

      <Dialog
        title={done ? "Password Changed" : "Change Password"}
        open={open}
        onClose={() => setOpen(false)}
      >
        {done ? (
          <>
            <p role="status" className="mt-2 text-lg">
              Your password is changed. You stay signed in here, and are signed
              out everywhere else.
            </p>
            <div className="mt-6 flex justify-end">
              <Button kind="main" onClick={() => setOpen(false)}>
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
