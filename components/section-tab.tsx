import type { ReactNode } from "react";
import { frameStyles } from "@/components/frame";

type SectionTabProps = {
  as?: "h1" | "h2";
  children: ReactNode;
};

/** Section heading styled as the game's active tab sitting on a rule. */
export function SectionTab({ as: Heading = "h2", children }: SectionTabProps) {
  return (
    <div className="flex border-b border-edge-bright/70">
      <Heading
        className={`${frameStyles({ shape: "tab", tone: "active" })} min-w-40 px-8 py-2 text-center font-display text-base text-white`}
      >
        {children}
      </Heading>
    </div>
  );
}
