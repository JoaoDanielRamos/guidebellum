import { useId, type ComponentProps, type ReactNode } from "react";
import { CheckIcon } from "@/components/ui/icons";

export type FieldProps = {
  label: string;
  name: string;
  /** A line of help that always shows. */
  hint?: string;
  /** What is wrong with the value. The field turns red while it is set. */
  error?: string;
  /** Good news about the value, such as a name being free. */
  ok?: string;
  /** How much has been typed, out of how much fits. */
  counter?: { value: number; max: number };
};

type Lines = Pick<FieldProps, "hint" | "error" | "ok">;

/** The box a value is typed in. */
export const FIELD_BOX =
  "w-full border bg-void px-3 text-lg text-white outline-none placeholder:text-text-dim/50 focus:ring-2 focus:ring-sky/40";

export function fieldBorder(error?: string) {
  return error ? "border-red-400" : "border-edge focus:border-edge-bright";
}

/** The lines under a field that describe it, for `aria-describedby`. */
export function describedBy(id: string, { hint, error, ok }: Lines) {
  const ids = [
    error && `${id}-error`,
    ok && `${id}-ok`,
    hint && `${id}-hint`,
  ].filter(Boolean);

  return ids.length > 0 ? ids.join(" ") : undefined;
}

type FieldFrameProps = Omit<FieldProps, "name"> & {
  /** The id of the input inside. The lines below take their ids from it. */
  id: string;
  children: ReactNode;
};

/** What stands around an input: its label and counter above, its lines below. */
export function FieldFrame({
  id,
  label,
  hint,
  error,
  ok,
  counter,
  children,
}: FieldFrameProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-base text-text">
          {label}
        </label>
        {counter && (
          <span
            className={`text-sm tabular-nums ${counter.value > counter.max ? "text-red-300" : "text-text-dim/70"}`}
          >
            {counter.value} / {counter.max}
          </span>
        )}
      </div>

      <div className="mt-1">{children}</div>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-base text-red-300"
        >
          {error}
        </p>
      )}
      {ok && (
        <p
          id={`${id}-ok`}
          role="status"
          className="mt-1 flex items-center gap-1 text-base text-emerald-300"
        >
          <CheckIcon className="size-4 shrink-0" />
          {ok}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-text-dim/80">
          {hint}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = FieldProps & Omit<ComponentProps<"input">, "name">;

/** One line of text with its label, and what is said about it underneath. */
export function TextField({
  label,
  name,
  type = "text",
  hint,
  error,
  ok,
  counter,
  className = "",
  ...input
}: TextFieldProps) {
  const id = useId();

  return (
    <FieldFrame
      id={id}
      label={label}
      hint={hint}
      error={error}
      ok={ok}
      counter={counter}
    >
      <input
        {...input}
        id={id}
        name={name}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error, ok })}
        className={`h-11 ${FIELD_BOX} ${fieldBorder(error)} ${className}`}
      />
    </FieldFrame>
  );
}
