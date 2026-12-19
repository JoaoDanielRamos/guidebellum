import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  AccountCorner,
  SignInLinks,
} from "@/components/accounts/account-corner";
import { ConfirmStrip } from "@/components/accounts/confirm-strip";
import {
  SiteMenu,
  SiteMenuFallback,
  SiteNav,
  SiteNavFallback,
} from "@/components/site/site-nav";
import { SoundToggle } from "@/components/site/sound-toggle";
import { UnitStrip, UnitStrips } from "@/components/units/unit-strips";
import { units } from "@/lib/game/units";
import { NAME, TAGLINE } from "@/lib/site/site";

// The units lined up in the header, from cool colours to warm. The first ones
// only come in where the screen is wide enough to leave the wordmark clear.
const ROSTER = [
  { slug: "arclight", show: "hidden xl:block" },
  { slug: "vortex", show: "hidden xl:block" },
  { slug: "raiden", show: "hidden lg:block" },
  { slug: "marksman", show: "" },
  { slug: "fire-badger", show: "" },
  { slug: "vulcan", show: "" },
];

/**
 * The top of every page: the wordmark over a battlefield, with the site's
 * sections as tabs along its bottom edge. The tab that is current stands in
 * for the page's own heading. On a phone it is one slim bar that stays at the
 * top, with the sections in a menu.
 */
export function SiteHeader() {
  const roster = ROSTER.flatMap(({ slug, show }) => {
    const unit = units.find((unit) => unit.slug === slug);
    return unit ? { unit, show } : [];
  });

  return (
    <>
      <header className="relative isolate overflow-hidden border-b border-edge-bright/70 bg-void max-sm:sticky max-sm:top-0 max-sm:z-45">
        <Image
          src="/site/battlefield.png"
          alt=""
          width={1920}
          height={536}
          sizes="100vw"
          preload
          // Enlarged a little: the picture's own edges are notched for the lobby.
          className="absolute inset-0 -z-30 size-full scale-110 object-cover opacity-60 brightness-175 contrast-125"
        />
        {/* The battlefield is brown in the game. This turns it the site's blue. */}
        <div className="absolute inset-0 -z-30 bg-signal-deep mix-blend-color" />

        <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6">
          <UnitStrips className="absolute inset-y-0 right-0 -z-20 hidden mask-l-from-70% mask-l-to-100% md:flex">
            {roster.map(({ unit, show }, index) => (
              <UnitStrip
                key={unit.slug}
                style={{ animationDelay: `${index * 70}ms` }}
                className={`bg-edge-bright motion-safe:animate-deploy ${show}`}
              >
                <Image
                  src={unit.image}
                  alt=""
                  fill
                  sizes="10rem"
                  className="object-cover object-[50%_14%]"
                />
              </UnitStrip>
            ))}
          </UnitStrips>

          {/* Shade behind the wordmark and above the tabs, over all the art. */}
          <div className="absolute inset-y-0 -left-[50vw] right-1/2 -z-10 bg-linear-to-r from-void/90 from-50% to-transparent" />
          <div className="absolute -inset-x-[50vw] bottom-0 -z-10 h-16 bg-linear-to-t from-void/90 to-transparent" />

          {/*
           * On a phone one row: the wordmark, the account and the menu,
           * which holds the sections and the sound. From `sm` up the tagline
           * and the tabs come back, and the account joins the sound button in
           * the corner.
           */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1.5 py-2.5 sm:block sm:pt-5 sm:pb-4 md:pt-8 md:pb-6 lg:pt-10 lg:pb-8">
            <Link
              href="/"
              className="justify-self-start bg-linear-to-b from-white to-sky bg-clip-text font-display text-lg font-bold tracking-wide whitespace-nowrap text-transparent uppercase drop-shadow-[0_0_1.5rem_rgb(56_105_177/0.75)] sm:text-4xl lg:text-5xl"
            >
              {NAME}
            </Link>
            <p className="text-xl text-sky max-sm:hidden sm:mt-1 lg:mt-2 lg:text-2xl">
              {TAGLINE}
            </p>

            {/*
             * After the wordmark for the keyboard, in the corner for the
             * eye. Side by side where the wordmark leaves room, one under
             * the other where it does not, with the wider account on top,
             * clear of the tagline.
             */}
            <div className="contents sm:absolute sm:top-3 sm:right-6 sm:flex sm:flex-col-reverse sm:items-end sm:gap-1 md:top-4 lg:flex-row lg:items-start lg:gap-2">
              {/* Out of sight on a phone, where the menu has the switch, but still the one that plays the sounds. */}
              <SoundToggle className="max-sm:hidden" />
              {/* On a phone it gives way before the wordmark does. */}
              <div className="flex min-w-0 justify-end">
                {/* The way back it offers depends on the path, as the tabs do. */}
                <Suspense fallback={<SignInLinks />}>
                  <AccountCorner />
                </Suspense>
              </div>
            </div>

            {/* It lights the section the visitor is in, as the tabs do. */}
            <Suspense fallback={<SiteMenuFallback />}>
              <SiteMenu />
            </Suspense>
          </div>

          {/* Which tab is current depends on the path, and a unit page is
            prerendered once without one. */}
          <Suspense fallback={<SiteNavFallback />}>
            <SiteNav />
          </Suspense>
        </div>
      </header>
      <ConfirmStrip />
    </>
  );
}
