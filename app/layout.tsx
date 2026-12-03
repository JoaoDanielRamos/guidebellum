import type { Metadata } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
import Link from "next/link";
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
    default: "Mechacounter",
    template: "%s | Mechacounter",
  },
  description: "Unit stats, tech and matchups for Mechabellum.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${xolonium.variable} ${barlowCondensed.variable} h-full scheme-dark bg-hull antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-10%,rgb(41_73_124/0.22),transparent_60%)] font-sans text-lg leading-snug text-text">
        <header className="border-b border-edge/40">
          <div className="mx-auto flex w-full max-w-7xl items-baseline justify-between gap-4 px-4 py-4 sm:px-6">
            <Link href="/" className="font-display text-xl text-ice">
              Mechacounter
            </Link>
            <p className="text-base text-text-dim">Unit reference for Mechabellum</p>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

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
