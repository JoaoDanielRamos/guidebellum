import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthPanel } from "@/components/accounts/auth-panel";
import {
  safeNext,
  SERVICE_NAMES,
  SERVICES,
  withNext,
} from "@/lib/accounts/rules";
import { db } from "@/lib/server/db";
import { currentUser } from "@/lib/server/session";
import { suggestedUsername } from "@/lib/server/users";
import { WelcomeForm } from "./welcome-form";

export const metadata: Metadata = {
  title: "One Last Step",
  robots: { index: false },
};

/**
 * Where a first sign-in through Discord or Google lands: the account
 * exists, and has no username yet. Whoever has one is sent on.
 */
async function Body({
  searchParams,
}: Pick<PageProps<"/welcome">, "searchParams">) {
  const [user, query] = await Promise.all([currentUser(), searchParams]);
  const next = safeNext(typeof query.next === "string" ? query.next : null);

  if (!user) redirect(withNext("/sign-in", next));
  if (user.username) redirect(next);

  const service = SERVICES.find((each) => user.ways[each]);

  return (
    <>
      <p className="mt-2 text-xl">
        {service && `You signed in with ${SERVICE_NAMES[service]}. `}
        Pick the username you&apos;ll go by here.
      </p>
      <WelcomeForm
        next={next}
        suggestion={await suggestedUsername(db, user.id)}
      />
    </>
  );
}

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <AuthPanel>
      <h1 className="font-display text-3xl text-white">One Last Step</h1>
      <Suspense>
        <Body searchParams={searchParams} />
      </Suspense>
    </AuthPanel>
  );
}
