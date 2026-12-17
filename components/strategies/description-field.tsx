"use client";

import dynamic from "next/dynamic";
import { FieldFrame } from "@/components/ui/text-field";
import { descriptionLength } from "@/lib/strategies/description";
import { DESCRIPTION_MAX } from "@/lib/strategies/rules";

/** Its library is fetched where a description is written and nowhere else. */
const DescriptionEditor = dynamic(
  () => import("@/components/strategies/description-editor"),
  {
    ssr: false,
    // As high as the editor, so nothing moves when it is there.
    loading: () => (
      <div aria-busy className="h-[12.6rem] border border-edge bg-void" />
    ),
  },
);

/** What an empty description asks for. */
export const DESCRIPTION_ASKS =
  "What is the plan? What does it beat, and what beats it?";

type DescriptionFieldProps = {
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

/** The description of a strategy, as a field of a form. */
export function DescriptionField({
  value,
  onChange,
  error,
}: DescriptionFieldProps) {
  return (
    <FieldFrame
      label="Description"
      name="description"
      hint="Optional."
      counter={{ value: descriptionLength(value), max: DESCRIPTION_MAX }}
      error={error}
    >
      {({ id, className, "aria-describedby": describedBy }) => (
        <DescriptionEditor
          field={{ id, className, "aria-describedby": describedBy }}
          label="Description"
          value={value}
          onChange={onChange}
          invalid={error !== undefined}
          placeholder={DESCRIPTION_ASKS}
        />
      )}
    </FieldFrame>
  );
}
