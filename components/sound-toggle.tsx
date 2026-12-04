"use client";

import { useEffect } from "react";
import { frameStyles } from "@/components/frame";
import { SoundOffIcon, SoundOnIcon } from "@/components/icons";
import { track } from "@/lib/analytics";
import { listenForControls, setMuted, useMuted } from "@/lib/button-sounds";

/**
 * Turns the game's button sounds on and off, and is what plays them: while it
 * is on the page, every control sounds as the game's own buttons do.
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
      className={`${frameStyles({ shape: "button", tone: "raised" })} grid size-10 place-items-center transition-colors hover:text-white hover:before:bg-edge-bright ${
        muted ? "text-text-dim" : "text-sky"
      } ${className}`}
    >
      {/* The name stays the same and the pressed state says which way it is. */}
      <span className="sr-only">Sound</span>
      {muted ? (
        <SoundOffIcon className="size-5" />
      ) : (
        <SoundOnIcon className="size-5" />
      )}
    </button>
  );
}
