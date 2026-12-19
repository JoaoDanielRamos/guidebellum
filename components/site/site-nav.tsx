"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { SoundMenuItem } from "@/components/site/sound-toggle";
import { Frame, frameStyles } from "@/components/ui/frame";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { MENU_PANEL, usePopoverMenu } from "@/components/ui/popover-menu";
import { SECTIONS } from "@/lib/site/sections";

/**
 * Whether a section is the one the visitor is in. `segment` is the first part
 * of the path, and is left out when not known.
 */
function isHere(segments: (string | null)[], segment?: string | null) {
  return segment !== undefined && segments.includes(segment);
}

/** Says that a section is new, beside its name. */
function NewMark() {
  return (
    <span className="ml-2 align-middle text-[0.55rem] tracking-widest text-credit-soft">
      NEW
    </span>
  );
}

/** The tabs along the header's bottom edge. A phone has the menu instead. */
function NavTabs({ segment }: { segment?: string | null }) {
  return (
    <nav aria-label="Main" className="max-sm:hidden">
      {/* On a narrow screen the tabs can be wider than it, so the row scrolls. The padding keeps a focus ring from being cut off by that. */}
      <ul className="-mx-1 -mt-1 flex items-end gap-1.5 overflow-x-auto px-1 pt-1 [scrollbar-width:none]">
        {SECTIONS.map(({ href, label, segments, isNew }) => {
          const isCurrent = isHere(segments, segment);

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={`${frameStyles({
                  shape: "tab",
                  tone: isCurrent ? "active" : "raised",
                })} block px-3 py-2 text-center font-display text-sm whitespace-nowrap transition-colors lg:min-w-40 lg:px-8 lg:text-base ${
                  isCurrent
                    ? "text-white"
                    : `${isNew ? "text-sky" : "text-text-dim"} hover:text-white hover:before:bg-edge-bright`
                }`}
              >
                {label}
                {isNew && <NewMark />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The sections on a phone, where the header is one slim bar: a button that
 * opens them as a menu, with the switch for the sounds under them.
 */
function NavMenu({ segment }: { segment?: string | null }) {
  const { open, close, button, panel } = usePopoverMenu();

  return (
    <>
      <button
        {...button}
        type="button"
        aria-label="Menu"
        className={`${frameStyles({ shape: "button", tone: open ? "picked" : "raised" })} grid h-9 w-11 place-items-center text-sky hover:before:bg-edge-bright sm:hidden`}
      >
        {open ? (
          <CloseIcon className="size-5" />
        ) : (
          <MenuIcon className="size-5" />
        )}
      </button>

      <div {...panel} className={`${MENU_PANEL} w-[calc(100vw-2rem)]`}>
        <Frame tone="lit" className="py-2">
          <nav aria-label="Main">
            {SECTIONS.map(({ href, label, segments, isNew }) => {
              const isCurrent = isHere(segments, segment);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={close}
                  className={`flex h-12 items-center px-4 font-display text-base ${
                    isCurrent
                      ? "bg-signal-deep text-white shadow-[inset_3px_0_0_var(--color-sky)]"
                      : `${isNew ? "text-sky" : "text-text-dim"} hover:bg-panel hover:text-white`
                  }`}
                >
                  {label}
                  {isNew && <NewMark />}
                </Link>
              );
            })}
          </nav>
          <div className="mx-4 my-2 h-px bg-edge/50" />
          <SoundMenuItem />
        </Frame>
      </div>
    </>
  );
}

/** The site's sections as tabs, with the one the visitor is in lit up. */
export function SiteNav() {
  return <NavTabs segment={useSelectedLayoutSegment()} />;
}

/** The same tabs with none lit, for while the path is not known yet. */
export function SiteNavFallback() {
  return <NavTabs />;
}

/** The sections as a phone's menu, with the one the visitor is in lit up. */
export function SiteMenu() {
  return <NavMenu segment={useSelectedLayoutSegment()} />;
}

/** The same menu with none lit, for while the path is not known yet. */
export function SiteMenuFallback() {
  return <NavMenu />;
}
