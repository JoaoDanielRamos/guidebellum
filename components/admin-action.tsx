"use client";

import { useRef, useState } from "react";
import { FAILED } from "@/lib/accounts/auth-client";

/** What an action said: that it is done, or why it was not, and beside what. */
export type Said = { at: string; words: string; wrong: boolean };

/**
 * Runs the owner's actions on the Admin page, one at a time, and keeps what
 * the last one said. `at` names the place on the page that shows it.
 */
export function useOwnerAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said>();

  /** It answers whether the action went through. */
  async function run(
    at: string,
    action: () => Promise<{ error: string } | void>,
    done: string,
  ): Promise<boolean> {
    if (running.current) return false;

    running.current = true;
    setBusy(true);
    setSaid(undefined);

    let went = false;
    try {
      const refused = await action();
      went = !refused;
      setSaid({ at, words: refused ? refused.error : done, wrong: !went });
    } catch {
      setSaid({ at, words: FAILED, wrong: true });
    }

    running.current = false;
    setBusy(false);
    return went;
  }

  return { busy, said, run, forget: () => setSaid(undefined) };
}

type SaidLineProps = { said: Said | undefined; className?: string };

/** What the last action said, in red when it did not go through. */
export function SaidLine({ said, className = "" }: SaidLineProps) {
  if (!said) return null;

  return (
    <p
      role={said.wrong ? "alert" : "status"}
      className={`text-base ${said.wrong ? "text-red-300" : "text-sky"} ${className}`}
    >
      {said.words}
    </p>
  );
}
