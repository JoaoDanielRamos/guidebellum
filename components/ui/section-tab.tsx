import type { ReactNode } from "react";
import { frameStyles } from "@/components/ui/frame";

/** Section heading styled as the game's active tab sitting on a rule. */
export function SectionTab({ children }: { children: ReactNode }) {
  return (
    <div className="flex border-b border-edge-bright/70">
      <h2
        className={`${frameStyles({ shape: "tab", tone: "active" })} min-w-40 px-8 py-2 text-center font-display text-base text-white`}
      >
        {children}
      </h2>
    </div>
  );
}
