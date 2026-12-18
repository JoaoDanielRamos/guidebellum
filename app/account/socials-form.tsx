"use client";

import { useState, type SubmitEvent } from "react";
import { SocialMark } from "@/components/accounts/social-links";
import { Button } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { saveSocials } from "@/lib/accounts/actions";
import { NETWORKS, type NetworkId, type Socials } from "@/lib/accounts/socials";
import { FAILED, type Refused } from "@/lib/site/refused";
import { MARK, ROW } from "./look";

/** The fields as the form holds them: every network, empty where none. */
const fieldsOf = (socials: Socials) =>
  Object.fromEntries(
    NETWORKS.map(({ id }) => [id, socials[id] ?? ""]),
  ) as Record<NetworkId, string>;

/**
 * The Socials of the account page: one field a network, with its address
 * written before it, and one Save Socials for all of them.
 */
export function SocialsForm({ kept }: { kept: Socials }) {
  const [fields, setFields] = useState(() => fieldsOf(kept));
  const [refused, setRefused] = useState<Refused<NetworkId>>();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setRefused(undefined);
    setSaved(false);
    try {
      const outcome = await saveSocials(fields);
      if ("error" in outcome) {
        setRefused(outcome);
      } else {
        setFields(fieldsOf(outcome.saved));
        setSaved(true);
      }
    } catch {
      setRefused({ error: FAILED });
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={save} className="mt-3">
      <ul className="divide-y divide-edge/40">
        {NETWORKS.map(({ id, name, address }) => {
          const wrong = refused?.field === id;

          return (
            <li key={id} className={ROW}>
              <span className={MARK}>
                <SocialMark id={id} className="size-6 text-white" />
              </span>
              <label
                htmlFor={`social-${id}`}
                className="w-28 text-lg text-white"
              >
                {name}
              </label>
              <div
                className={`flex h-11 min-w-0 flex-1 basis-60 items-center border bg-void px-3 text-lg focus-within:ring-2 focus-within:ring-sky/40 ${
                  wrong
                    ? "border-red-400"
                    : "border-edge focus-within:border-edge-bright"
                }`}
              >
                <span aria-hidden className="shrink-0 text-text-dim">
                  {address}
                </span>
                <input
                  id={`social-${id}`}
                  name={id}
                  value={fields[id]}
                  onChange={(event) => {
                    setFields({ ...fields, [id]: event.target.value });
                    setSaved(false);
                  }}
                  placeholder="yourname"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={wrong || undefined}
                  className="h-full min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-text-dim/50"
                />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <FormProblem problem={refused?.error} />
        {saved && (
          <p role="status" className="text-base text-ice">
            Saved.
          </p>
        )}
        <Button kind="main" type="submit" disabled={busy}>
          Save Socials
        </Button>
      </div>
    </form>
  );
}
