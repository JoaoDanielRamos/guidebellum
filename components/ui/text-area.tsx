import type { ComponentProps } from "react";
import { FieldFrame, type FieldProps } from "@/components/ui/text-field";

type TextAreaProps = FieldProps &
  Omit<ComponentProps<"textarea">, "name" | "className">;

/** Several lines of text, with the same label and lines as a text field. */
export function TextArea({
  label,
  name,
  hint,
  error,
  ok,
  counter,
  ...area
}: TextAreaProps) {
  return (
    <FieldFrame {...{ label, name, hint, error, ok, counter }}>
      {(field) => (
        <textarea
          rows={6}
          {...area}
          {...field}
          className={`block resize-y py-2 ${field.className}`}
        />
      )}
    </FieldFrame>
  );
}
