"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { changeUsername } from "@/lib/accounts/actions";
import { authClient, FAILED } from "@/lib/accounts/auth-client";
import {
  USERNAME,
  USERNAME_HOLD_DAYS,
  USERNAME_SAME,
  USERNAME_TAKEN,
  usernameProblem,
} from "@/lib/accounts/rules";

/** How long typing has to rest before a name is asked about. */
const REST = 400;

type FormProps = {
  /** The username the player has, as they typed it. */
  current: string;
  onCancel: () => void;
};

function Form({ current, onCancel }: FormProps) {
  const [name, setName] = useState("");
  const [nameLeft, setNameLeft] = useState(false);
  /** What the server last said about a name, kept with the name it was about. */
  const [answer, setAnswer] = useState<{ name: string; free: boolean }>();
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  // Their own name in other capitals is theirs to take, though nobody else
  // could have it.
  const own = name.toLowerCase() === current.toLowerCase();

  useEffect(() => {
    if (own || usernameProblem(name)) return;

    let stale = false;
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await authClient.isUsernameAvailable({
          username: name,
        });
        if (data && !stale) {
          setAnswer({ name: name.toLowerCase(), free: data.available });
        }
      } catch {
        // The server checks again when the name is changed.
      }
    }, REST);

    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [name, own]);

  const rule = name === "" ? undefined : usernameProblem(name);
  // A name still being typed is not yet too short.
  const typing = name.length < USERNAME.min && !nameLeft && !tried;
  const known =
    !own && answer?.name === name.toLowerCase() ? answer : undefined;
  const same = name === current ? USERNAME_SAME : undefined;
  const nameError = typing
    ? undefined
    : (rule ?? same ?? (known?.free === false ? USERNAME_TAKEN : undefined));
  const nameOk = !rule && known?.free ? `${name} is available.` : undefined;

  async function change(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    if (busy || usernameProblem(name) || same || known?.free === false) return;

    setBusy(true);
    setProblem(undefined);
    try {
      const refused = await changeUsername(name);
      if (!refused) {
        // A page loaded anew, so that all of it knows the player's name.
        window.location.reload();
        return;
      }

      if (refused.error === USERNAME_TAKEN) {
        setAnswer({ name: name.toLowerCase(), free: false });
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

      <TextField
        label="New Username"
        name="username"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => setNameLeft(true)}
        error={nameError}
        ok={nameOk}
        hint={`${USERNAME.min} to ${USERNAME.max} letters, numbers, _ or -.`}
      />

      <p role="alert" className="text-base text-red-300">
        {problem}
      </p>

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
