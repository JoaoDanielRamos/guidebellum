import type { Metadata } from "next";
import Link from "next/link";
import { frameStyles } from "@/components/ui/frame";

export const metadata: Metadata = { title: "Page Not Found" };

/** Shown for an address the site has nothing at, a unit that does not exist included. */
export default function NotFound() {
  return (
    <div className="py-6 sm:py-10">
      <h1 className="font-display text-2xl text-white sm:text-3xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-prose text-xl text-text">
        The site has nothing at this address. A link may be out of date, or
        the address may have been mistyped.
      </p>
      <Link
        href="/"
        className={`${frameStyles({ shape: "button", tone: "raised" })} mt-6 inline-block px-5 py-2 font-display text-sm uppercase text-ice transition-colors hover:text-white sm:px-8`}
      >
        All units
      </Link>
    </div>
  );
}
