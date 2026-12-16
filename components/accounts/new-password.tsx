import { useState } from "react";
import { TextField } from "@/components/ui/text-field";
import {
  PASSWORD_LEAKED,
  PASSWORD_MIN,
  passwordProblem,
  passwordsProblem,
} from "@/lib/accounts/rules";

/**
 * A new password as it is typed twice, and whether it will do. The server
 * checks it again when it is sent.
 */
export function useNewPassword() {
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState("");
  const [confirmLeft, setConfirmLeft] = useState(false);
  const [tried, setTried] = useState(false);
  // A password the server refused as leaked, to say so while it is typed.
  const [leaked, setLeaked] = useState<string>();

  const short = passwordProblem(value);
  const pair = passwordsProblem(value, confirm);

  return {
    value,
    confirm,
    /**
     * Told of a try to send the password, after which all that is wrong with
     * it is said. It answers whether the password can be sent.
     */
    check(): boolean {
      setTried(true);
      return !pair;
    },
    /** Told that the server refused the password as a leaked one. */
    refuseLeaked: () => setLeaked(value),
    /** What the two fields show. See `NewPasswordFields`. */
    fields: {
      onPassword: setValue,
      onConfirm: setConfirm,
      onConfirmLeft: () => setConfirmLeft(true),
      passwordError: tried
        ? (short ?? (value === leaked ? PASSWORD_LEAKED : undefined))
        : undefined,
      confirmError:
        !short && pair && (tried || (confirmLeft && confirm !== ""))
          ? pair
          : undefined,
    },
  };
}

/** What one of the two fields is called on the page, and by the browser. */
type Called = { label: string; name: string };

type NewPasswordFieldsProps = {
  password: ReturnType<typeof useNewPassword>;
  first: Called;
  second: Called;
};

/** The two fields a new password is typed in. */
export function NewPasswordFields({
  password: { value, confirm, fields },
  first,
  second,
}: NewPasswordFieldsProps) {
  const { passwordError, confirmError } = fields;

  return (
    <>
      <TextField
        {...first}
        type="password"
        autoComplete="new-password"
        required
        value={value}
        onChange={(event) => fields.onPassword(event.target.value)}
        error={passwordError}
        // The error says the same words.
        hint={
          passwordError ? undefined : `At least ${PASSWORD_MIN} characters.`
        }
      />
      <TextField
        {...second}
        type="password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(event) => fields.onConfirm(event.target.value)}
        onBlur={fields.onConfirmLeft}
        error={confirmError}
      />
    </>
  );
}
