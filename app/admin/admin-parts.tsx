import Form from "next/form";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";

/** How a score is written: the site's minus is "−". */
export const scored = (score: number) => String(score).replace("-", "−");

/** Why a delete is not offered: the sign-in is more than a day old. */
export const WHY_NO_DELETE =
  "Deleting needs a sign-in from the last day. Sign out and sign in again first.";

type FindFormProps = {
  /** The tab of the page that shows what is found. */
  tab: string;
  label: string;
  /** What the address calls the thing that is looked for. */
  name: string;
  /** What was looked for, if anything was. */
  asked?: string;
  onFind: () => void;
};

/** Looks up one player or one strategy, by the page's own address. */
export function FindForm({ tab, label, name, asked, onFind }: FindFormProps) {
  return (
    <Form
      // A field of its own for each one looked for, so it shows that one.
      key={asked ?? ""}
      action="/admin"
      prefetch={false}
      onSubmit={onFind}
      className="flex items-end gap-2"
    >
      <input type="hidden" name="tab" value={tab} />
      <div className="flex-1">
        <TextField
          label={label}
          name={name}
          defaultValue={asked}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </div>
      <Button kind="secondary" type="submit">
        Find
      </Button>
    </Form>
  );
}
