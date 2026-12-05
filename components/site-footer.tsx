import Image from "next/image";
import Link from "next/link";
import { Frame } from "@/components/frame";
import { GAME, MAKER } from "@/lib/site-links";

const MANUAL = [
  { href: "/", label: "Units" },
  { href: "/upgrades", label: "Powers & Upgrades" },
  { href: "/specialists", label: "Specialists" },
  { href: "/lab", label: "Unit Lab" },
  { href: "/board", label: "Board Planner" },
];

const OFFICIAL = [
  { href: GAME.site, label: "Official Site" },
  { href: GAME.steam, label: "Steam" },
  { href: GAME.epic, label: "Epic Games Store" },
  { href: GAME.discord, label: "Discord" },
];

const HEADING = "font-display text-base text-white";
// As a block of its own a link is as tall as its line, which is enough to press.
const LINK = "inline-block text-text-dim transition-colors hover:text-white";
const NEW_TAB = <span className="sr-only"> (opens in a new tab)</span>;

/**
 * The foot of every page: the way around the site, the way to the game, and
 * who owns what.
 */
export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden bg-void">
      {/* The header's battlefield again, upside down and fainter, so the page
          ends on the ground it opened on. */}
      <Image
        src="/site/battlefield.png"
        alt=""
        width={1920}
        height={536}
        sizes="100vw"
        className="absolute inset-0 -z-30 size-full scale-110 -scale-y-110 object-cover opacity-45 brightness-175 contrast-125"
      />
      <div className="absolute inset-0 -z-30 bg-signal-deep mix-blend-color" />
      <div className="absolute inset-0 -z-20 bg-linear-to-b from-void/60 to-void" />

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="bg-linear-to-b from-white to-sky bg-clip-text font-display text-2xl font-bold tracking-wide text-transparent uppercase drop-shadow-[0_0_1.5rem_rgb(56_105_177/0.75)] sm:text-3xl"
            >
              Guidebellum
            </Link>
            <p className="mt-1 text-xl text-sky">
              The unofficial field manual for Mechabellum.
            </p>
            <p className="mt-4 max-w-sm text-text-dim">
              Every unit, tech, item, reinforcement card and specialist in the
              game, on pages you can read outside a match.
            </p>
          </div>

          <nav aria-labelledby="footer-manual">
            <h2 id="footer-manual" className={HEADING}>
              The Manual
            </h2>
            <ul className="mt-3 space-y-1.5">
              {MANUAL.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className={LINK}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-game">
            <h2 id="footer-game" className={HEADING}>
              The Game
            </h2>
            <ul className="mt-3 space-y-1.5">
              {OFFICIAL.map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK}
                  >
                    {label}
                    {NEW_TAB}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Frame className="mt-10 p-5 sm:p-6">
          <h2 className={HEADING}>Fan Made and Unofficial</h2>
          <div className="mt-3 grid gap-x-10 gap-y-3 text-base text-text-dim lg:grid-cols-3">
            <p>
              Guidebellum is a fan project. It is not affiliated with, endorsed
              by or sponsored by Game River or Dreamhaven.
            </p>
            <p>
              Mechabellum is developed by Game River and published by
              Dreamhaven. The game, its name, logo, artwork and data belong to
              them and their licensors. What is shown here was read from the
              game, to help people learn it.
            </p>
            <p>
              The site is free and makes no money. It shows no ads, sells
              nothing and earns nothing from the links to the stores. It
              counts its visits, and which of its tools get used, with
              PostHog. It sets no cookie for that and cannot tell one
              day&apos;s visitor from the next day&apos;s.
            </p>
          </div>
          <p className="mt-5 border-t border-edge/60 pt-4 text-base text-text-dim">
            Made by {MAKER.name}. The source is on{" "}
            <a
              href={MAKER.source}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky underline decoration-edge underline-offset-4 transition-colors hover:text-white hover:decoration-sky"
            >
              GitHub
              {NEW_TAB}
            </a>
            .
          </p>
        </Frame>

        <p className="mt-6 text-base text-text-dim/70">
          ©2026 Valve Corporation. Steam and the Steam logo are trademarks
          and/or registered trademarks of Valve Corporation in the U.S. and/or
          other countries. Epic Games, the Epic Games logo and the Epic Games
          Store are trademarks or registered trademarks of Epic Games, Inc. in
          the United States of America and elsewhere.
        </p>
      </div>
    </footer>
  );
}
