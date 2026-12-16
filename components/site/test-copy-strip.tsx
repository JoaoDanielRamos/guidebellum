import { DOMAIN, SITE_URL } from "@/lib/site/site";

/**
 * A thin strip above the header of a test copy of the site, so that nobody
 * takes it for the real one or expects what they make there to last.
 */
export function TestCopyStrip() {
  return (
    <div className="border-b border-credit/40 bg-credit/10">
      <p className="mx-auto max-w-7xl px-4 py-2 text-base text-credit-soft sm:px-6">
        This is a test site. What you make here may be deleted. The real site is{" "}
        <a href={SITE_URL} className="text-white underline underline-offset-4">
          {DOMAIN}
        </a>
        .
      </p>
    </div>
  );
}
