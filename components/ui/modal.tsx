"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ModalProps = {
  open: boolean;
  /** Asked for by Escape. It stays until `open` says otherwise. */
  onClose: () => void;
  /** The id of its heading. */
  labelledBy: string;
  /** Where it stands and how large it is. */
  className: string;
  children: ReactNode;
};

/**
 * A layer over the page, which is dimmed behind it. It is the browser's own
 * modal dialog, which keeps focus inside it, closes on Escape and puts focus
 * back where it was. Keyboard shortcuts of the page behind look for an open
 * one and stand still.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  className,
  children,
}: ModalProps) {
  const box = useRef<HTMLDialogElement>(null);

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
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A browser may close it on a second Escape whatever the page says.
      onClose={() => {
        if (open) onClose();
      }}
      className={`bg-transparent text-text backdrop:bg-void/75 backdrop:backdrop-blur-[2px] ${className}`}
    >
      {open && children}
    </dialog>
  );
}
