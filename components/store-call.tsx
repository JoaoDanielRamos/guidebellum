"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import posthog from "posthog-js";
import { frameStyles } from "@/components/frame";
import { EpicGamesLogo, SteamLogo } from "@/components/store-logos";
import { GAME } from "@/lib/site-links";

type StorePlateProps = {
  href: string;
  /** Said after the words on the plate, where only the logo names the store. */
  store: string;
  tone: "active" | "raised";
  logo: ReactNode;
  title: string;
  note: string;
};

/**
 * A link to one store: its logo, then what following the link gets you. The
 * logo keeps clear space on every side and a rule between it and the words,
 * so that it stands on its own. On a phone the words go under the logo.
 */
function StorePlate({ href, store, tone, logo, title, note }: StorePlateProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => posthog.capture("store_link_followed", { store })}
      className={`${frameStyles({ shape: "button", tone })} flex flex-col transition duration-150 hover:brightness-120 active:brightness-95 sm:flex-row sm:items-center`}
    >
      <span className="p-5">{logo}</span>
      <span className="mx-5 h-px bg-white/30 sm:mx-0 sm:h-12 sm:w-px" />
      <span className="flex flex-wrap items-baseline gap-x-3 px-5 py-3 sm:block sm:pr-6">
        <span className="block font-display text-xl text-white">{title}</span>
        {/* Sky blue is too close to the lit plate to read on it. */}
        <span
          className={`block text-lg ${tone === "active" ? "text-white/85" : "text-sky"}`}
        >
          {note}
        </span>
      </span>
      {/* The name a screen reader gets starts with the words that show. */}
      <span className="sr-only">
        {store} (opens in a new tab)
      </span>
    </a>
  );
}

/**
 * The invitation to get the game, above the footer of every page. The picture
 * is one of the game's loading screens in its own colours, the one piece of
 * art on the site that is not tinted blue.
 */
export function StoreCall() {
  return (
    <section
      aria-labelledby="store-call-title"
      className="relative isolate overflow-hidden border-y border-edge-bright/70 bg-void"
    >
      {/* A glow behind the words, so the side the picture fades into is not flat. */}
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(70%_120%_at_15%_60%,rgb(41_73_124/0.45),transparent_70%)]" />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
        {/* Across the top on a phone, fading down into the words. On a wide
            screen it fills the right and fades away to both sides. */}
        <Image
          src="/site/key-art.png"
          alt=""
          width={2048}
          height={922}
          sizes="(min-width: 64rem) 72rem, 100vw"
          className="absolute inset-x-0 top-0 -z-10 h-60 w-full max-w-none mask-b-from-45% mask-b-to-100% object-cover object-[66%_50%] sm:h-72 lg:inset-x-auto lg:-right-40 lg:h-full lg:w-6xl lg:mask-b-from-100% lg:mask-l-from-50% lg:mask-l-to-100% lg:mask-r-from-85% lg:mask-r-to-100%"
        />

        <div className="pt-44 pb-10 sm:pt-56 lg:py-20">
          <h2 id="store-call-title">
            <Image
              src="/site/mechabellum.png"
              alt="Mechabellum"
              width={640}
              height={66}
              sizes="20rem"
              className="h-auto w-64 sm:w-80"
            />
            <span className="mt-5 block bg-linear-to-b from-white to-sky bg-clip-text font-display text-4xl font-bold tracking-wide text-transparent uppercase drop-shadow-[0_0_1.5rem_rgb(56_105_177/0.75)] sm:text-5xl">
              Play free today
            </span>
          </h2>
          <p className="mt-4 max-w-md text-xl text-sky">
            The Free Edition on Steam costs nothing to download and play. The
            full game is sold on Steam and on the Epic Games Store.
          </p>

          <ul className="mt-8 flex flex-wrap gap-4">
            <li className="w-full sm:w-auto">
              <StorePlate
                href={GAME.steam}
                store="steam"
                tone="active"
                logo={<SteamLogo className="h-[3.125rem] w-auto text-white" />}
                title="Play Free"
                note="The Free Edition"
              />
            </li>
            <li className="w-full sm:w-auto">
              <StorePlate
                href={GAME.epic}
                store="epic_games"
                tone="raised"
                logo={
                  <EpicGamesLogo className="h-[3.125rem] w-auto text-white" />
                }
                title="Get the Game"
                note="Epic Games Store"
              />
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
