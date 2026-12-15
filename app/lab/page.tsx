import type { Metadata } from "next";
import { LabUnitPicker } from "@/components/lab/lab-unit-picker";

export const metadata: Metadata = {
  title: "Unit Lab: A Mechabellum Unit Calculator",
  description:
    "Put levels, tech, reinforcements and items on a Mechabellum unit and see its stats and what it all costs.",
};

export default function LabPage() {
  return (
    <>
      {/* The header's lit tab is the title people see. */}
      <h1 className="sr-only">Unit Lab</h1>

      <p className="max-w-prose text-xl text-text">
        Pick a unit. Then set its level and add tech, reinforcements and an
        item to see how its stats come out and what it all costs.
      </p>
      <div className="mt-6">
        <LabUnitPicker />
      </div>
    </>
  );
}
