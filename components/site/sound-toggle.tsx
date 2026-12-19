"use client";

import { useEffect } from "react";
import { frameStyles } from "@/components/ui/frame";
import { SoundOffIcon, SoundOnIcon } from "@/components/ui/icons";
import { track } from "@/lib/site/analytics";
import {
  listenForControls,
  setMuted,
  useMuted,
} from "@/lib/site/button-sounds";

/**
 * The switch itself, in the look of the place it stands in. The sounds are
 * off until asked for, so it says so in words: a crossed speaker alone could
 * pass for a site that has no sound to turn on.
 */
function SoundSwitch({ className }: { className: string }) {
  const muted = useMuted();

  return (
    <button
      type="button"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted);
        track("sound_toggled", { muted: !muted });
      }}
      className={`${className} ${muted ? "text-text" : "text-sky"}`}
    >
      {muted ? (
        <SoundOffIcon className="size-5" />
      ) : (
        <SoundOnIcon className="size-5" />
      )}
      {/* The name stays the same and the pressed state says which way it is. */}
      <span>
        Sound<span aria-hidden="true"> {muted ? "Off" : "On"}</span>
      </span>
    </button>
  );
}

/**
 * Turns the game's button sounds on and off, and is what plays them: while it
 * is on the page, every control sounds as the game's own buttons do.
 */
export function SoundToggle({ className = "" }: { className?: string }) {
  useEffect(listenForControls, []);

  return (
    <SoundSwitch
      className={`${frameStyles({ shape: "button", tone: "raised" })} flex h-10 items-center gap-2 pr-3.5 pl-3 text-base whitespace-nowrap transition-colors hover:text-white hover:before:bg-edge-bright ${className}`}
    />
  );
}

/**
 * The same switch as a row of the menu a phone has. The header's own switch
 * is still on the page there, out of sight, and plays the sounds, so this one
 * only turns them on and off.
 */
export function SoundMenuItem() {
  return (
    <SoundSwitch className="flex h-12 w-full items-center gap-3 px-4 text-left text-lg hover:bg-panel hover:text-white" />
  );
}
