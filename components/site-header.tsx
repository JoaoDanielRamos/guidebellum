import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AccountCorner, SignInLink } from "@/components/account-corner";
import { ConfirmStrip } from "@/components/confirm-strip";
import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import { SoundToggle } from "@/components/sound-toggle";
import { units } from "@/lib/units";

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

// A slice of unit art leans this way: a parallelogram.
const SLANT = "[clip-path:polygon(34%_0,100%_0,66%_100%,0_100%)]";

/**
 * The top of every page: the wordmark over a battlefield, with the site's
 * sections as tabs along its bottom edge. The tab that is current stands in
 * for the page's own heading.
 */
export function SiteHeader() {
  const roster = ROSTER.flatMap(({ slug, show }) => {
    const unit = units.find((unit) => unit.slug === slug);
    return unit ? { unit, show } : [];
  });

  return (
    <>
      <header className="relative isolate overflow-hidden border-b border-edge-bright/70 bg-void">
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
          {/* Slices of unit art, cut on the slant and packed edge to edge. */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 -z-20 hidden mask-l-from-70% mask-l-to-100% pl-13 md:flex"
          >
            {roster.map(({ unit, show }, index) => (
              // The outer shape is the bright edge, the inner one the picture.
              <div
                key={unit.slug}
                style={{ animationDelay: `${index * 70}ms` }}
                className={`relative -ml-13 h-full w-40 bg-edge-bright motion-safe:animate-deploy ${SLANT} ${show}`}
              >
                <div className={`absolute inset-x-0.5 inset-y-0 ${SLANT}`}>
                  <Image
                    src={unit.image}
                    alt=""
                    fill
                    sizes="10rem"
                    className="object-cover object-[50%_14%]"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Shade behind the wordmark and above the tabs, over all the art. */}
          <div className="absolute inset-y-0 -left-[50vw] right-1/2 -z-10 bg-linear-to-r from-void/90 from-50% to-transparent" />
          <div className="absolute -inset-x-[50vw] bottom-0 -z-10 h-16 bg-linear-to-t from-void/90 to-transparent" />

          {/*
           * On a phone the tagline shares its row with the account, and
           * folds when the account needs the room. From `sm` up the account
           * leaves the row and joins the sound button in the corner.
           */}
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1 pt-5 sm:block sm:pb-4 md:pt-8 md:pb-6 lg:pt-10 lg:pb-8">
            <Link
              href="/"
              className="col-start-1 row-start-1 justify-self-start bg-linear-to-b from-white to-sky bg-clip-text font-display text-2xl font-bold tracking-wide whitespace-nowrap text-transparent uppercase drop-shadow-[0_0_1.5rem_rgb(56_105_177/0.75)] sm:text-4xl lg:text-5xl"
            >
              Guidebellum
            </Link>
            <p className="col-start-1 row-start-2 pb-5 text-base text-sky sm:mt-1 sm:pb-0 sm:text-xl lg:mt-2 lg:text-2xl">
              The unofficial field manual for Mechabellum.
            </p>

            {/*
             * After the wordmark for the keyboard, in the corner for the
             * eye. Side by side where the wordmark leaves room, one under
             * the other where it does not.
             */}
            <div className="contents sm:absolute sm:top-3 sm:right-6 sm:flex sm:flex-col sm:items-end sm:gap-1 md:top-4 lg:flex-row lg:items-start lg:gap-2">
              <SoundToggle className="max-sm:absolute! max-sm:top-3 max-sm:right-4" />
              <div className="col-start-2 row-start-2 justify-self-end">
                {/* The way back it offers depends on the path, as the tabs do. */}
                <Suspense fallback={<SignInLink />}>
                  <AccountCorner />
                </Suspense>
              </div>
            </div>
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
