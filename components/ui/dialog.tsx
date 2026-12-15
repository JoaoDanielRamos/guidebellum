"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Frame } from "@/components/ui/frame";

type DialogProps = {
  title: string;
  open: boolean;
  /** Asked for by Escape. The dialog stays until `open` says otherwise. */
  onClose: () => void;
  /** Red for what cannot be undone. */
  tone?: "lit" | "danger";
  children: ReactNode;
};

/**
 * A panel over the page that has to be answered or dismissed. It is the
 * browser's own modal dialog, which keeps focus inside it, closes on Escape
 * and puts focus back where it was. Keyboard shortcuts of the page behind
 * look for an open one and stand still.
 */
export function Dialog({
  title,
  open,
  onClose,
  tone = "lit",
  children,
}: DialogProps) {
  const box = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useEffect(() => {
    const dialog = box.current;
    if (!dialog || !open) return;

    dialog.showModal();

    // The page behind stays where it is.
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = before;
      dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={box}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A browser may close it on a second Escape whatever the page says.
      onClose={() => {
        if (open) onClose();
      }}
      className="mx-auto mt-[min(6rem,8vh)] max-h-[calc(100dvh-2rem)] w-xl max-w-[calc(100vw-2rem)] overflow-y-auto bg-transparent text-text backdrop:bg-void/75 backdrop:backdrop-blur-[2px]"
    >
      {open && (
        <Frame tone={tone} className="p-6">
          <h2 id={heading} className="font-display text-2xl text-white">
            {title}
          </h2>
          {children}
        </Frame>
      )}
    </dialog>
  );
}
