import type { Metadata } from "next";
import { Barlow_Condensed } from "next/font/google";
import localFont from "next/font/local";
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
        {children}
      </body>
    </html>
  );
}
