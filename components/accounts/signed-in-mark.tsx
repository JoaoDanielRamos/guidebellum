import { HINT_COOKIE, HINT_SET } from "@/lib/accounts/rules";

/**
 * Says on the page's root, before anything is drawn, whether the browser
 * carries the mark that someone signed in here. A page is built the same for
 * everyone, as for a visitor without the mark, and stays so until it is
 * live. For that moment this lets it hold back what is only right for such
 * a visitor, with `in-data-signed-in:`, and not show it and take it away.
 */
export function SignedInMark() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `if(document.cookie.split("; ").includes("${HINT_COOKIE}=${HINT_SET}"))document.documentElement.dataset.signedIn=""`,
      }}
    />
  );
}
