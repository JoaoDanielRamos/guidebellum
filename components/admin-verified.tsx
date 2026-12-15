"use client";

import Link from "next/link";
import { setVerified } from "@/app/admin/actions";
import { VerifiedBadge } from "@/components/accounts/verified-badge";
import { SaidLine, useOwnerAction } from "@/components/admin-action";
import { Button } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import type { VerifiedPlayer } from "@/lib/server/users";

const DAY = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

type AdminVerifiedProps = {
  /** Whoever got the badge last comes first. */
  players: VerifiedPlayer[];
};

/** Everyone who has the Verified badge, and the way to take it away. */
export function AdminVerified({ players }: AdminVerifiedProps) {
  const { busy, said, run } = useOwnerAction();

  return (
    <Frame className="px-5 py-2">
      <SaidLine said={said} className="py-3" />
      {players.length === 0 && <p className="py-3 text-lg">Nobody has it.</p>}

      <ul className="divide-y divide-edge/40">
        {players.map(
          ({ username, displayUsername, verifiedAt, strategies }) => (
            <li
              key={username}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
            >
              <Link
                href={`/players/${displayUsername}`}
                prefetch={false}
                className="flex items-center gap-2 text-lg text-sky hover:text-white"
              >
                {displayUsername} <VerifiedBadge />
              </Link>
              <span className="text-base text-text-dim">
                verified {DAY.format(new Date(verifiedAt))} · {strategies}{" "}
                {strategies === 1 ? "strategy" : "strategies"}
              </span>
              <span className="ml-auto">
                <Button
                  kind="danger"
                  disabled={busy}
                  onClick={() =>
                    run(
                      "list",
                      () => setVerified(username, false),
                      `${displayUsername} no longer has the badge.`,
                    )
                  }
                >
                  Take Badge Away
                </Button>
              </span>
            </li>
          ),
        )}
      </ul>
    </Frame>
  );
}
