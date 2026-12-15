"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormProblem } from "@/components/ui/form-problem";
import { disconnectService } from "@/lib/accounts/actions";
import { authClient, TOO_MANY } from "@/lib/accounts/auth-client";
import { NOT_RECENT, SERVICE_NAMES, type Service } from "@/lib/accounts/rules";
import { track } from "@/lib/site/analytics";
import { FAILED } from "@/lib/site/refused";

type ServiceProps = { service: Service };

/** The line under a way to sign in, for why it could not be changed. */
const UNDER = "basis-full empty:hidden";

/**
 * Connect on the account page. The player leaves for the service and comes
 * back here, with the service added as a way in to this account.
 */
export function ConnectService({ service }: ServiceProps) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const label = `Connect ${SERVICE_NAMES[service]}`;

  async function leave() {
    const here = (query: string) =>
      `${window.location.origin}/account?${query}`;

    setBusy(true);
    setProblem(undefined);
    try {
      const { error } = await authClient.linkSocial({
        provider: service,
        callbackURL: here(`connected=${service}`),
        errorCallbackURL: here(`tried=${service}`),
      });
      // Without an error the browser is already on its way.
      if (!error) return;
      setProblem(
        error.code === "SESSION_NOT_FRESH"
          ? NOT_RECENT
          : error.status === 429
            ? TOO_MANY
            : FAILED,
      );
    } catch {
      setProblem(FAILED);
    }
    setBusy(false);
  }

  return (
    <>
      <Button
        kind="secondary"
        onClick={leave}
        disabled={busy}
        aria-label={label}
      >
        Connect
      </Button>
      <FormProblem problem={problem} always className={UNDER} />
    </>
  );
}

/**
 * Disconnect on the account page. The last way in to an account cannot be
 * taken away, so its button does nothing and the row says why.
 */
export function DisconnectService({
  service,
  only,
}: ServiceProps & { only: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function disconnect() {
    setBusy(true);
    setProblem(undefined);
    try {
      const refused = await disconnectService(service);
      if (refused) setProblem(refused.error);
      // The page drawn again, with the row as it now is.
      else router.refresh();
    } catch {
      setProblem(FAILED);
    }
    setBusy(false);
  }

  return (
    <>
      <Button
        kind="secondary"
        onClick={disconnect}
        disabled={busy || only}
        aria-label={`Disconnect ${SERVICE_NAMES[service]}`}
      >
        Disconnect
      </Button>
      <FormProblem problem={problem} always className={UNDER} />
    </>
  );
}

/**
 * Stands on the page a trip to a service came back to. The address said how
 * the trip went. That is counted when a service was connected, and taken out
 * of the address, so that the page opened again says and counts nothing.
 */
export function TripNoted({ connected }: { connected?: Service }) {
  useEffect(() => {
    if (!window.location.search) return;

    window.history.replaceState(null, "", window.location.pathname);
    if (connected) track("account_method_linked", { method: connected });
  }, [connected]);

  return null;
}
