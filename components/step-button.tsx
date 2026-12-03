import type { ReactNode } from "react";

type StepButtonProps = {
  /** What the button does, for those who cannot see its sign. */
  label: string;
  /** Set at the end of the range. The button stays focusable. */
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

/** A small square button that moves a number by one. */
export function StepButton({
  label,
  disabled = false,
  onClick,
  children,
}: StepButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="grid size-8 shrink-0 place-items-center border border-edge text-sky transition-colors hover:border-edge-bright hover:text-white aria-disabled:border-edge/40 aria-disabled:text-text-dim/40"
    >
      {children}
    </button>
  );
}
