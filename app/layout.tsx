import type { Metadata } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StoreCall } from "@/components/store-call";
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
  title: {
    default: "Guidebellum",
    template: "%s | Guidebellum",
  },
  description:
    "Units, powers, upgrades and specialists for Mechabellum, taken from the game.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Below `lg` a tooltip and the lab's totals are pinned to the bottom of
      // the screen. The padding keeps what the keyboard moves to clear of them.
      className={`${xolonium.variable} ${barlowCondensed.variable} h-full scroll-pb-24 scheme-dark bg-hull antialiased lg:scroll-pb-0`}
    >
      <body className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-10%,rgb(41_73_124/0.22),transparent_60%)] font-sans text-lg leading-snug text-text">
        {/* The first stop for the keyboard, out of sight until it is one. */}
        <a
          href="#content"
          className="fixed top-3 left-3 z-50 -translate-y-[200%] border border-edge-bright bg-signal-deep px-4 py-2.5 font-display text-sm text-white focus-visible:translate-y-0"
        >
          Skip to Content
        </a>

        <SiteHeader />

        {/* It takes the focus from the link above, and shows no ring for it. */}
        <main
          id="content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8"
        >
          {children}
        </main>

        <StoreCall />
        <SiteFooter />
      </body>
    </html>
  );
}
