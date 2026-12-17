"use client";

import { useId, type ReactNode } from "react";
import { Frame } from "@/components/ui/frame";
import { Modal } from "@/components/ui/modal";

type DialogProps = {
  title: string;
  open: boolean;
  /** Asked for by Escape. The dialog stays until `open` says otherwise. */
  onClose: () => void;
  /** Red for what cannot be undone. */
  tone?: "lit" | "danger";
  children: ReactNode;
};

/** A panel over the page that has to be answered or dismissed. See `Modal`. */
export function Dialog({
  title,
  open,
  onClose,
  tone = "lit",
  children,
}: DialogProps) {
  const heading = useId();

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy={heading}
      className="mx-auto mt-[min(6rem,8vh)] max-h-[calc(100dvh-2rem)] w-xl max-w-[calc(100vw-2rem)] overflow-y-auto"
    >
      <Frame tone={tone} className="p-6">
        <h2 id={heading} className="font-display text-2xl text-white">
          {title}
        </h2>
        {children}
      </Frame>
    </Modal>
  );
}
