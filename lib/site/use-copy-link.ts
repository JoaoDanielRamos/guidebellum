import { useState } from "react";

/**
 * A button that copies a link to a page of the site: its label, which says
 * for two seconds how the copying went, and what it does when it is pressed.
 */
export function useCopyLink(
  /** The page's address on the site. */
  address: string,
  onCopied?: () => void,
) {
  const [label, setLabel] = useState<
    "Copy Link" | "Link Copied" | "Copy Failed"
  >("Copy Link");

  function copy() {
    navigator.clipboard
      .writeText(window.location.origin + address)
      .then(
        () => {
          setLabel("Link Copied");
          onCopied?.();
        },
        // A browser can refuse. The address bar still holds the link.
        () => setLabel("Copy Failed"),
      )
      .then(() => window.setTimeout(() => setLabel("Copy Link"), 2000));
  }

  return { label, copy };
}
