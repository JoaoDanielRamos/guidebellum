"use client";

import { useState, type ReactNode } from "react";
import { frameStyles } from "@/components/frame";
import { ServiceLogo } from "@/components/service-logo";
import {
  SERVICE_NAMES,
  STEAM_SIGN_IN,
  withNext,
  withVia,
  type Service,
} from "@/lib/account-rules";
import { authClient, FAILED, TOO_MANY } from "@/lib/auth-client";

type ProviderButtonProps = {
  provider: Service;
  /** Where the player goes once signed in. */
  next: string;
  /** "Continue with" where an account may exist, "Sign up with" where one is made. */
  verb?: string;
  /** Told when the trip to the service could not start. */
  onProblem?: (words: string | undefined) => void;
};

const PLATE = `${frameStyles({ shape: "button", tone: "raised" })} flex w-full items-center text-left transition duration-150 hover:brightness-125 active:brightness-95 disabled:opacity-50 disabled:hover:brightness-100`;

function Face({ provider, verb }: { provider: Service; verb: string }) {
  return (
    <>
      <span className="grid w-14 shrink-0 place-items-center py-2.5">
        <ServiceLogo service={provider} className="size-6" />
      </span>
      <span className="h-7 w-px bg-white/20" />
      <span className="px-4 text-lg font-semibold text-white">
        {verb} {SERVICE_NAMES[provider]}
      </span>
    </>
  );
}

/**
 * A way in through another service, after the store buttons at the foot of
 * every page: the service's mark, a rule, then the words. The player leaves
 * for the service and comes back signed in. Whoever is new is sent on to pick
 * a username first.
 */
export function ProviderButton({
  provider,
  next,
  verb = "Continue with",
  onProblem,
}: ProviderButtonProps) {
  const [busy, setBusy] = useState(false);

  // Steam is the site's own two addresses, so its button is a plain link.
  if (provider === "steam") {
    return (
      <a href={withNext(STEAM_SIGN_IN, next)} className={PLATE}>
        <Face provider={provider} verb={verb} />
      </a>
    );
  }

  async function leave() {
    // Whole addresses: a path alone may hold only a few characters there.
    const here = (path: string) => window.location.origin + path;
    const back = new URLSearchParams();
    if (next !== "/") back.set("next", next);
    back.set("tried", provider);

    setBusy(true);
    onProblem?.(undefined);
    try {
      const { error } = await authClient.signIn.social({
        provider,
        callbackURL: here(withVia(next, provider)),
        newUserCallbackURL: here(withVia(withNext("/welcome", next), provider)),
        errorCallbackURL: here(`/sign-in?${back}`),
      });
      // Without an error the browser is already on its way.
      if (!error) return;
      onProblem?.(error.status === 429 ? TOO_MANY : FAILED);
    } catch {
      onProblem?.(FAILED);
    }
    setBusy(false);
  }

  return (
    <button type="button" onClick={leave} disabled={busy} className={PLATE}>
      <Face provider={provider} verb={verb} />
    </button>
  );
}

type ProviderButtonsProps = Omit<ProviderButtonProps, "provider"> & {
  /** The services this deployment is set up for. */
  providers: readonly Service[];
  /** Why a trip to a service ended back here, when one did. */
  notice?: string;
  /** What follows the buttons: the form they stand before. */
  children: ReactNode;
};

/**
 * The services first, then a line, then the form for an email and a
 * password. With no service set up there is only the form.
 */
export function ProviderButtons({
  providers,
  notice,
  children,
  ...button
}: ProviderButtonsProps) {
  if (providers.length === 0) return <div className="mt-6">{children}</div>;

  return (
    <>
      {notice && (
        <p role="alert" className="mt-4 text-base text-red-300">
          {notice}
        </p>
      )}
      <div className={`${notice ? "mt-4" : "mt-6"} space-y-2`}>
        {providers.map((provider) => (
          <ProviderButton key={provider} provider={provider} {...button} />
        ))}
      </div>
      <p className="my-5 flex items-center gap-3 text-sm text-text-dim">
        <span className="h-px flex-1 bg-edge/60" />
        or with your email
        <span className="h-px flex-1 bg-edge/60" />
      </p>
      {children}
    </>
  );
}
