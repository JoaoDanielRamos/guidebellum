import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StoreCall } from "@/components/store-call";
import { SITE_URL } from "@/lib/site";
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
    default: "Guidebellum | The Unofficial Field Manual for Mechabellum",
    template: "%s | Guidebellum",
  },
  description:
    "Stats, tech and items for every Mechabellum unit, with the powers, upgrades and specialists, a unit calculator and a board planner. Read from the game's files.",
  applicationName: "Guidebellum",
  // What a link to the site shows where it is shared. A page's own title and
  // description fill in the rest, and the picture is app/opengraph-image.jpg.
  openGraph: {
    type: "website",
    siteName: "Guidebellum",
    locale: "en_US",
    url: "./",
  },
  twitter: { card: "summary_large_image" },
};

// The colour a phone's browser takes for its own bars: the page's darkest.
export const viewport: Viewport = { themeColor: "#0b0d13" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${xolonium.variable} ${barlowCondensed.variable} h-full scheme-dark bg-hull antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-10%,rgb(41_73_124/0.22),transparent_60%)] font-sans text-lg leading-snug text-text">
        <SiteHeader />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

        <StoreCall />
        <SiteFooter />
      </body>
    </html>
  );
}
