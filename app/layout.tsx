import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
import { SignedInMark } from "@/components/accounts/signed-in-mark";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { StoreCall } from "@/components/site/store-call";
import { TestCopyStrip } from "@/components/site/test-copy-strip";
import { NAME, SHARED, SITE_URL, titled, VOID } from "@/lib/site/site";
import { isTestCopy } from "@/lib/site/test-copy";
import "./globals.css";

const xolonium = localFont({
  src: [
    { path: "./fonts/Xolonium-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Xolonium-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-xolonium",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  // Addresses in the metadata are worked out from this one. Each page names
  // itself as the address to index, whichever domain it was reached through.
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "./" },
  title: {
    default: `${NAME} | The Unofficial Field Manual for Competitive Mechabellum`,
    template: titled("%s"),
  },
  description:
    "Stats, tech and items for every Mechabellum unit, with the powers, upgrades and specialists, a unit calculator and a board planner. Read from the game's files.",
  applicationName: NAME,
  // What a link to the site shows where it is shared. A page's own title and
  // description fill in the rest, and the picture is app/opengraph-image.jpg.
  openGraph: { ...SHARED, url: "./" },
  twitter: { card: "summary_large_image" },
};

// The colour a phone's browser takes for its own bars: the page's darkest.
export const viewport: Viewport = { themeColor: VOID };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Below `lg` a tooltip and the lab's totals are pinned to the bottom of
      // the screen, and on a phone the header's bar to the top. The padding
      // keeps what the keyboard moves to clear of them.
      className={`${xolonium.variable} ${barlowCondensed.variable} h-full scroll-pb-24 scheme-dark bg-hull antialiased max-sm:scroll-pt-16 lg:scroll-pb-0`}
      // `SignedInMark` writes on this tag before the page is live.
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-10%,rgb(41_73_124/0.22),transparent_60%)] font-sans text-lg leading-snug text-text">
        <SignedInMark />

        {/* The first stop for the keyboard, out of sight until it is one. */}
        <a
          href="#content"
          className="fixed top-3 left-3 z-50 -translate-y-[200%] border border-edge-bright bg-signal-deep px-4 py-2.5 font-display text-sm text-white focus-visible:translate-y-0"
        >
          Skip to Content
        </a>

        {isTestCopy(process.env.VERCEL_ENV) && <TestCopyStrip />}
        <SiteHeader />

        {/*
         * A page may let a row run past its column, out to the edges of the
         * screen. What goes further than that is cut off here, so it never
         * makes the page scroll sideways.
         */}
        <div className="flex w-full flex-1 flex-col overflow-x-clip">
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {/*
             * Where the link above puts the focus, with no ring to show for
             * it. It is a mark of its own and not `main` itself: a parent
             * that can take the focus takes it at every press on plain
             * content inside, and a menu open there reads that as the focus
             * having left it.
             */}
            <div id="content" tabIndex={-1} className="outline-none" />
            {children}
          </main>
        </div>

        <StoreCall />
        <SiteFooter />
      </body>
    </html>
  );
}
