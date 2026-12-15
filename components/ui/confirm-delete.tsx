import { useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";

type ConfirmDeleteProps = {
  /** What goes with it. How to confirm is said after it. */
  children: ReactNode;
  /** What has to be typed: the name of what is deleted. */
  name: string;
  /** The field it is typed in. */
  field: { label: string; name: string; autoCapitalize?: string };
  /** Said when something else was typed. */
  mismatch: string;
  /** Why the last try was refused, if it was. */
  refused?: string;
  busy: boolean;
  /** Told that what was typed changed, which takes `refused` back. */
  onType: () => void;
  onConfirm: (typed: string) => void;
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
  refused,
  busy,
  onType,
  onConfirm,
  onCancel,
}: ConfirmDeleteProps) {
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (typed.trim() !== name) {
      setWrong(true);
      return;
    }

    onConfirm(typed);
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
            setWrong(false);
            onType();
          }}
          error={wrong ? mismatch : refused}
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
