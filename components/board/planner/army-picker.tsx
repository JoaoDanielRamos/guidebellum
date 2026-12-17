import { useRef, useState } from "react";
import { OptionSquare } from "@/components/board/planner/board-option";
import { Price } from "@/components/board/planner/board-picker";
import { PickerShell } from "@/components/board/planner/plan-picker";
import { TimesTaken } from "@/components/ui/times-taken";
import {
  isTowerUpgrade,
  metresOf,
  timesOf,
  withoutOrphans,
} from "@/lib/board/army-purchases";
import type { Army, Side } from "@/lib/board/layout";
import { changesReach } from "@/lib/board/reach";
import type { ArmyPurchase } from "@/lib/board/types";
import { canStand, CENTER_NAMES, firstOf } from "@/lib/game/centers";
import { artOf } from "@/lib/game/icon-art";

/** Where each purchase is made, in the order the list shows them. */
const SHELVES: { label: string; holds: (purchase: ArmyPurchase) => boolean }[] =
  [
    {
      label: "Reinforcement Cards",
      holds: (purchase) => !isTowerUpgrade(purchase),
    },
    ...(["research", "command"] as const).map((center) => ({
      label: CENTER_NAMES[center],
      holds: (purchase: ArmyPurchase) =>
        isTowerUpgrade(purchase) && purchase.center === center,
    })),
  ];

type PurchaseRowProps = {
  purchase: ArmyPurchase;
  side: Side;
  times: number;
  /** The name of the purchase this one waits for, while it does. */
  waitsFor?: string;
  onChange: (times: number) => void;
};

/**
 * One purchase in the list: a click buys it and a second click gives it back.
 * One the game offers again has a counter once it is bought.
 */
function PurchaseRow({
  purchase,
  side,
  times,
  waitsFor,
  onChange,
}: PurchaseRowProps) {
  const row = useRef<HTMLButtonElement>(null);
  const most = timesOf(purchase);
  const counted = most > 1 && times > 0;
  const waits = waitsFor !== undefined;

  return (
    <li className="flex items-center gap-2 p-1 hover:bg-panel has-[[aria-pressed=true]]:bg-panel">
      <button
        ref={row}
        type="button"
        aria-pressed={times > 0}
        aria-disabled={waits}
        onClick={waits ? undefined : () => onChange(times > 0 ? 0 : 1)}
        className="group/option flex min-w-0 flex-1 items-center gap-2.5 text-left aria-disabled:cursor-not-allowed"
      >
        <OptionSquare
          icon={purchase.icon}
          art={artOf(purchase)}
          side={side}
          picked={times > 0}
          unavailable={waits}
          reaches={changesReach(purchase.effects)}
          asIs
        />
        <span className="min-w-0 flex-1">
          <span
            className={`block text-base leading-tight ${waits ? "text-text-dim" : "text-white"}`}
          >
            {purchase.name}
          </span>
          <span className="block text-sm leading-tight text-text-dim">
            {waits && <span className="text-sky">After {waitsFor} · </span>}
            {purchase.description}
          </span>
        </span>
        {!counted && <Price cost={purchase.cost} />}
      </button>
      {counted && (
        <span className="flex shrink-0 items-center gap-1">
          <TimesTaken
            name={purchase.name}
            times={times}
            most={most}
            onChange={(next) => {
              onChange(next);
              // The counter goes with the last one, so focus goes to the row.
              if (next === 0) row.current?.focus();
            }}
            className="w-5"
          />
        </span>
      )}
    </li>
  );
}

type ArmyPickerProps = {
  /** The id of its heading. */
  heading: string;
  side: Side;
  /** What can be bought for a whole army. */
  purchases: ArmyPurchase[];
  /** How many times the army has each purchase as the list opens, by its id. */
  bought: Army["purchases"];
  /** Leaves the army as it was. */
  onClose: () => void;
  /** Gives the army these in place of what it had. */
  onConfirm: (bought: Army["purchases"]) => void;
};

/**
 * Everything that can be bought for a whole army. As in the other lists of
 * Your Plan, the army has none of it until it is confirmed.
 */
export function ArmyPicker({
  heading,
  side,
  purchases,
  bought,
  onClose,
  onConfirm,
}: ArmyPickerProps) {
  const [taken, setTaken] = useState(bought);
  const count = purchases.filter(({ id }) => taken[id] > 0).length;
  const gain = metresOf(purchases, taken);

  return (
    <PickerShell
      heading={heading}
      title={side === "enemy" ? "Enemy Army Upgrades" : "Your Army Upgrades"}
      note="For every squad of the army · marked ones change range"
      count={`${count} picked`}
      told={
        gain > 0 ? (
          <>
            Ranged units reach <span className="text-white">{gain} m</span>{" "}
            further.
          </>
        ) : (
          "Nothing picked adds range."
        )
      }
      onClose={onClose}
      onConfirm={() => onConfirm(taken)}
    >
      {/* The cards fill the first column and the two centers share the
          second, one right under the other. */}
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[1.2fr_1fr] sm:grid-rows-[auto_1fr]">
        {SHELVES.map(({ label, holds }, place) => (
          <div
            key={label}
            role="group"
            aria-label={label}
            className={place === 0 ? "sm:row-span-2" : undefined}
          >
            <p className="mb-1.5 text-base text-text-dim">{label}</p>
            <ul className="flex flex-col gap-0.5">
              {purchases.filter(holds).map((purchase) => {
                const { id } = purchase;
                const times = taken[id] ?? 0;
                const first = firstOf(id);
                const waits =
                  times === 0 && !canStand(id, (other) => taken[other] > 0);

                return (
                  <PurchaseRow
                    key={id}
                    purchase={purchase}
                    side={side}
                    times={times}
                    waitsFor={
                      waits
                        ? purchases.find((other) => other.id === first)?.name
                        : undefined
                    }
                    // A II that was bought after the one taken off goes with it.
                    onChange={(next) =>
                      setTaken(withoutOrphans({ ...taken, [id]: next }))
                    }
                  />
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </PickerShell>
  );
}
