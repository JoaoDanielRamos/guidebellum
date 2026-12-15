import { useId, type ComponentProps } from "react";
import {
  describedBy,
  FIELD_BOX,
  fieldBorder,
  FieldFrame,
  type FieldProps,
} from "@/components/ui/text-field";

type TextAreaProps = FieldProps & Omit<ComponentProps<"textarea">, "name">;

/** Several lines of text, with the same label and lines as a text field. */
export function TextArea({
  label,
  name,
  rows = 6,
  hint,
  error,
  ok,
  counter,
  className = "",
  ...area
}: TextAreaProps) {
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
      <textarea
        {...area}
        id={id}
        name={name}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error, ok })}
        className={`block resize-y py-2 ${FIELD_BOX} ${fieldBorder(error)} ${className}`}
      />
    </FieldFrame>
  );
}
