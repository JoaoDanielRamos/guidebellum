import type { ReactNode } from "react";
import {
  socialLinks,
  type NetworkId,
  type Socials,
} from "@/lib/accounts/socials";

/** Each network's mark, drawn on a 24 by 24 square in the current colour. */
const MARKS: Record<NetworkId, ReactNode> = {
  x: (
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  ),
  instagram: (
    <>
      <rect
        x="2.2"
        y="2.2"
        width="19.6"
        height="19.6"
        rx="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle
        cx="12"
        cy="12"
        r="4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle cx="17.6" cy="6.4" r="1.4" />
    </>
  ),
  twitch: (
    <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
  ),
  youtube: (
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  ),
};

export function SocialMark({
  id,
  className = "",
}: {
  id: NetworkId;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className={`shrink-0 ${className}`}
    >
      {MARKS[id]}
    </svg>
  );
}

/**
 * A player's socials under their name: each network's mark and handle in the
 * link colour, with dots between. A phone shows the marks alone. Nothing
 * shows for a player who gave none.
 */
export function SocialLinks({ socials }: { socials: Socials }) {
  const links = socialLinks(socials);
  if (links.length === 0) return null;

  return (
    <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-base sm:gap-x-2">
      {links.map(({ id, name, href, shown }, index) => (
        <li key={id} className="flex items-center gap-2">
          {index > 0 && (
            <span aria-hidden className="text-text-dim max-sm:hidden">
              ·
            </span>
          )}
          <a
            href={href}
            target="_blank"
            // Written by the player: no standing passed on, and no way back.
            rel="ugc nofollow noopener noreferrer"
            aria-label={`${name}: ${shown}`}
            className="flex items-center gap-1.5 text-sky underline-offset-4 hover:text-white hover:underline"
          >
            <SocialMark id={id} className="size-5 sm:size-4" />
            <span className="max-sm:hidden">{shown}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
