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
 * Turns the game's button sounds on and off, and is what plays them: while it
 * is on the page, every control sounds as the game's own buttons do. They are
 * off until asked for, so the button says so in words: a crossed speaker
 * alone could pass for a site that has no sound to turn on.
 */
export function SoundToggle({ className = "" }: { className?: string }) {
  const muted = useMuted();

  useEffect(listenForControls, []);

  return (
    <button
      type="button"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted);
        track("sound_toggled", { muted: !muted });
      }}
      className={`${frameStyles({ shape: "button", tone: "raised" })} flex h-10 items-center gap-2 pr-3.5 pl-3 text-base whitespace-nowrap transition-colors hover:text-white hover:before:bg-edge-bright ${
        muted ? "text-text" : "text-sky"
      } ${className}`}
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
