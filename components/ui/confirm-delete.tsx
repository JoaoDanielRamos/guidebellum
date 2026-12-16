import { useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { FAILED, type Refused } from "@/lib/site/refused";

type ConfirmDeleteProps = {
  /** What goes with it. How to confirm is said after it. */
  children: ReactNode;
  /** What has to be typed: the name of what is deleted. */
  name: string;
  /** The field it is typed in. */
  field: { label: string; name: string; autoCapitalize?: string };
  /** Said when something else was typed. */
  mismatch: string;
  /** Deletes it, or says why not. */
  action: (typed: string) => Promise<Refused | void>;
  /** Called once it is gone. */
  onGone: () => void;
  onCancel: () => void;
};

/**
 * The form in a dialog that deletes something for good: it goes only once
 * its name is typed.
 */
export function ConfirmDelete({
  children,
  name,
  field,
  mismatch,
  action,
  onGone,
  onCancel,
}: ConfirmDeleteProps) {
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (typed.trim() !== name) {
      setProblem(mismatch);
      return;
    }

    setProblem(undefined);
    setBusy(true);
    let refused: Refused | void;
    try {
      refused = await action(typed);
    } catch {
      refused = { error: FAILED };
    }
    if (!refused) {
      onGone();
      return;
    }

    setProblem(refused.error);
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit}>
      <p className="mt-2 text-lg">
        {children} Type <span className="text-white">{name}</span> to confirm.
      </p>
      <div className="mt-4">
        <TextField
          {...field}
          autoComplete="off"
          spellCheck={false}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setProblem(undefined);
          }}
          error={problem}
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
