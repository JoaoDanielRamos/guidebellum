"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import {
  NewPasswordFields,
  useNewPassword,
} from "@/components/accounts/new-password";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormProblem } from "@/components/ui/form-problem";
import { TextField } from "@/components/ui/text-field";
import { addPassword } from "@/lib/accounts/actions";
import { authClient, TOO_MANY } from "@/lib/accounts/auth-client";
import { LEAKED_CODE } from "@/lib/accounts/rules";
import { FAILED } from "@/lib/site/refused";

const ADD = {
  title: "Add a Password",
  first: "Password",
  second: "Confirm Password",
  submit: "Add Password",
  done: "Password Added",
  told: "Your password is set. You can now sign in with your email and that password too.",
};

const CHANGE = {
  title: "Change Password",
  first: "New Password",
  second: "Confirm New Password",
  submit: "Change Password",
  done: "Password Changed",
  told: "Your password is changed. You stay signed in here, and are signed out everywhere else.",
};

type FormProps = {
  /** Whether the account has a password, which is then asked for first. */
  has: boolean;
  onDone: () => void;
  onCancel: () => void;
};

function Form({ has, onDone, onCancel }: FormProps) {
  const words = has ? CHANGE : ADD;
  const [current, setCurrent] = useState("");
  const password = useNewPassword();
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [failed, setFailed] = useState<string>();

  /** Sends the new password, and says whether the account has it now. */
  async function send(): Promise<boolean> {
    if (!has) {
      const refused = await addPassword(password.value, password.confirm);
      if (refused) setFailed(refused.error);
      return !refused;
    }

    // The sign-in endpoint counts the tries.
    const { error } = await authClient.changePassword({
      currentPassword: current,
      newPassword: password.value,
      // A new password ends every other sign-in of the account.
      revokeOtherSessions: true,
    });
    if (error?.code === "INVALID_PASSWORD") setWrong(true);
    else if (error?.code === LEAKED_CODE) password.refuseLeaked();
    else if (error) setFailed(error.status === 429 ? TOO_MANY : FAILED);
    return !error;
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailed(undefined);
    if (!password.check() || busy || (has && current === "")) return;

    setBusy(true);
    try {
      if (await send()) {
        onDone();
        return;
      }
    } catch {
      setFailed(FAILED);
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} className="mt-4 space-y-4">
      {has && (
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
      )}
      <NewPasswordFields
        password={password}
        first={{ label: words.first, name: "new-password" }}
        second={{ label: words.second, name: "confirm-password" }}
      />

      <FormProblem problem={failed} always />

      <div className="flex justify-end gap-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button kind="main" type="submit" disabled={busy}>
          {words.submit}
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
  // The page is drawn again as soon as a password is added, and by then the
  // account has one. The dialog goes on from what it was opened with.
  const [had, setHad] = useState(has);
  const words = (open ? had : has) ? CHANGE : ADD;

  function close() {
    setOpen(false);
    // Drawn again in case it was not, so the row offers Change Password.
    if (done && !had) router.refresh();
  }

  return (
    <>
      <Button
        kind="secondary"
        onClick={() => {
          setDone(false);
          setHad(has);
          setOpen(true);
        }}
      >
        {words.title}
      </Button>

      <Dialog
        title={done ? words.done : words.title}
        open={open}
        onClose={close}
      >
        {done ? (
          <>
            <p role="status" className="mt-2 text-lg">
              {words.told}
            </p>
            <div className="mt-6 flex justify-end">
              <Button kind="main" onClick={close}>
                Done
              </Button>
            </div>
          </>
        ) : (
          <Form has={had} onDone={() => setDone(true)} onCancel={close} />
        )}
      </Dialog>
    </>
  );
}
