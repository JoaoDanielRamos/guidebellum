import type { Metadata } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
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
      className={`${xolonium.variable} ${barlowCondensed.variable} h-full scheme-dark bg-hull antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-10%,rgb(41_73_124/0.22),transparent_60%)] font-sans text-lg leading-snug text-text">
        <SiteHeader />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

        <StoreCall />
        <footer className="border-t border-edge/40">
          <p className="mx-auto w-full max-w-7xl px-4 py-4 text-base text-text-dim sm:px-6">
            Unofficial fan site. Mechabellum and its artwork belong to their
            respective owners.
          </p>
        </footer>
      </body>
    </html>
  );
}
