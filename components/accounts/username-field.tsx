import { useEffect, useState } from "react";
import { TextField } from "@/components/ui/text-field";
import { authClient } from "@/lib/accounts/auth-client";
import {
  USERNAME,
  USERNAME_HOLD_DAYS,
  USERNAME_SAME,
  USERNAME_TAKEN,
  usernameProblem,
} from "@/lib/accounts/rules";

/** How long typing has to rest before a name is asked about. */
const REST = 400;

const RULE = `${USERNAME.min} to ${USERNAME.max} letters, numbers, _ or -.`;

type UsernameOptions = {
  /** What the field starts with. */
  initial?: string;
  /** The username the player has already, when they are changing it. */
  current?: string;
};

/**
 * A username as it is typed, and whether it will do: the rules at once, and
 * whether it is free as soon as typing rests. The server checks all of it
 * again when the name is sent.
 */
export function useUsername({ initial = "", current }: UsernameOptions = {}) {
  const [name, setName] = useState(initial);
  const [left, setLeft] = useState(false);
  const [tried, setTried] = useState(false);
  /**
   * What the server last said about a name, kept with the name it was about.
   */
  const [answer, setAnswer] = useState<{ name: string; free: boolean }>();

  // Their own name in other capitals is theirs to take, though nobody else
  // could have it.
  const own = name.toLowerCase() === current?.toLowerCase();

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
        // The server checks again when the name is sent.
      }
    }, REST);

    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [name, own]);

  const rule = name === "" ? undefined : usernameProblem(name);
  // A name still being typed is not yet too short.
  const typing = name.length < USERNAME.min && !left && !tried;
  const known =
    !own && answer?.name === name.toLowerCase() ? answer : undefined;
  const same = name === current ? USERNAME_SAME : undefined;
  const taken = known?.free === false ? USERNAME_TAKEN : undefined;

  return {
    name,
    /**
     * Told of a try to send the name, after which a short one is said to be
     * short. It answers whether the name can be sent.
     */
    check(): boolean {
      setTried(true);
      return !usernameProblem(name) && !same && !taken;
    },
    /** Told that the server refused the name because someone has it. */
    refuseTaken: () => setAnswer({ name: name.toLowerCase(), free: false }),
    /** What the field shows. See `UsernameField`. */
    field: {
      value: name,
      onType: setName,
      onLeave: () => setLeft(true),
      error: typing ? undefined : (rule ?? same ?? taken),
      ok: !rule && known?.free ? `${name} is available.` : undefined,
    },
  };
}

type UsernameFieldProps = {
  username: ReturnType<typeof useUsername>;
  /** Set where a player who has a username picks another. */
  changing?: boolean;
};

/** The field a username is picked in. */
export function UsernameField({
  username: { field },
  changing = false,
}: UsernameFieldProps) {
  return (
    <TextField
      label={changing ? "New Username" : "Username"}
      name="username"
      autoComplete={changing ? "off" : "username"}
      autoCapitalize="none"
      spellCheck={false}
      required
      value={field.value}
      onChange={(event) => field.onType(event.target.value)}
      onBlur={field.onLeave}
      error={field.error}
      ok={field.ok}
      hint={
        changing
          ? RULE
          : `${RULE} It can be changed after ${USERNAME_HOLD_DAYS} days.`
      }
    />
  );
}
