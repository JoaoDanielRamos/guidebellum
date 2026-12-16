import type { ComponentProps } from "react";
import { frameStyles } from "@/components/ui/frame";

export type ButtonKind = "main" | "secondary" | "danger";

const KINDS: Record<ButtonKind, string> = {
  /** The one thing a form or a dialog is there to do. */
  main: `${frameStyles({ shape: "button", tone: "active" })} text-white`,
  secondary: `${frameStyles({ shape: "button", tone: "raised" })} text-sky hover:text-white`,
  /** What cannot be undone. */
  danger: `${frameStyles({ shape: "button", tone: "danger" })} text-red-300 hover:text-red-200`,
};

/** A button's look, also for a link that should stand as one. */
export function buttonStyles(kind: ButtonKind) {
  return `${KINDS[kind]} inline-flex items-center justify-center px-4 py-2.5 font-display text-sm tracking-wide uppercase transition duration-150 hover:brightness-125 active:brightness-95 disabled:opacity-50 disabled:hover:brightness-100 aria-disabled:opacity-50 aria-disabled:hover:brightness-100`;
}

type ButtonProps = { kind: ButtonKind } & ComponentProps<"button">;

export function Button({
  kind,
  type = "button",
  className = "",
  ...button
}: ButtonProps) {
  return (
    <button
      {...button}
      type={type}
      className={`${buttonStyles(kind)} ${className}`}
    />
  );
}
