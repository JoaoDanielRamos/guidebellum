import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  OptionSquare,
  PICKED,
  Tick,
} from "@/components/board/planner/board-option";
import { Price } from "@/components/board/planner/board-picker";
import { LineupSquads } from "@/components/board/planner/lineup-squads";
import { hpText, hpTone } from "@/components/openings/hp-change";
import { Artwork } from "@/components/ui/artwork";
import { Button } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import type {
  YourPlanLineup,
  YourPlanReinforcement,
  YourPlanSpecialist,
} from "@/lib/board/boards";
import { MOST_LINEUPS, MOST_SPECIALISTS } from "@/lib/board/layout";
import { lineupTable } from "@/lib/board/lineup-table";
import { artOf } from "@/lib/game/icon-art";
import { shortSpecialistName } from "@/lib/game/specialist-name";
import { toggled } from "@/lib/site/toggled";

/** What every list of Your Plan is opened with, over the page. */
export type PlanPickerProps<Option> = {
  /** The id of its heading. */
  heading: string;
  /** Everything there is to pick from. */
  options: Option[];
  /** The ids of what is in the plan as it opens. */
  inPlan: string[];
  /** Leaves the plan as it was. */
  onClose: () => void;
  /** Puts these in the plan in place of what was there. */
  onConfirm: (ids: string[]) => void;
};

/**
 * What is picked while a list is open. The plan has none of it until it is
 * confirmed, so closing the list takes nothing back.
 */
function usePicks<Option extends { id: string }>(
  { options, inPlan }: Pick<PlanPickerProps<Option>, "options" | "inPlan">,
  most = Infinity,
) {
  const [picks, setPicks] = useState(inPlan);
  // What the pointer or the keyboard is on.
  const [shown, setShown] = useState<string>();
  const isFull = picks.length >= most;

  return {
    count: picks.length,
    /** In the order of the list, so that the same picks are the same plan. */
    ids: options.flatMap(({ id }) => (picks.includes(id) ? id : [])),
    shown: options.find(({ id }) => id === shown),
    /** How the button of one thing in the list stands and what it does. */
    optionOf(id: string) {
      const picked = picks.includes(id);
      const unavailable = isFull && !picked;

      return {
        picked,
        unavailable,
        button: {
          type: "button" as const,
          "aria-pressed": picked,
          "aria-disabled": unavailable,
          onClick: unavailable ? undefined : () => setPicks(toggled(picks, id)),
          onPointerEnter: () => setShown(id),
          onFocus: () => setShown(id),
        },
      };
    },
  };
}

type PickerShellProps = {
  heading: string;
  title: string;
  note: string;
  /** How many are picked, in words. */
  count: string;
  /** What the pointer is on, or what to do to find out. */
  told: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
  children: ReactNode;
};

/**
 * The panel a list stands in. Only the list scrolls, so what is picked and the
 * two buttons are on screen however long it is. On a phone it fills the screen.
 */
export function PickerShell({
  heading,
  title,
  note,
  count,
  told,
  onClose,
  onConfirm,
  children,
}: PickerShellProps) {
  return (
    <Frame
      tone="lit"
      className="flex h-full flex-col sm:h-auto sm:max-h-[calc(100dvh-3rem)]"
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
        <h2
          id={heading}
          className="font-display text-lg text-white uppercase sm:text-xl"
        >
          {title}
        </h2>
        <p className="text-base text-text-dim max-sm:order-last max-sm:w-full">
          {note}
        </p>
        <p
          aria-live="polite"
          className="ml-auto font-display text-sm text-sky uppercase tabular-nums"
        >
          {count}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-5 [scrollbar-color:var(--color-edge)_transparent] [scrollbar-width:thin] sm:px-6">
        {children}
      </div>

      <div className="flex flex-col gap-3 border-t border-edge/50 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
        {/* It keeps room for the longest it can say, so the panel does not
            grow and shrink under the pointer. */}
        <p
          aria-live="polite"
          className="min-h-[3lh] flex-1 text-base text-text-dim sm:flex sm:items-center lg:min-h-[2lh]"
        >
          <span>{told}</span>
        </p>
        <div className="flex gap-2.5 max-sm:*:flex-1">
          <Button kind="secondary" onClick={onClose}>
            Close
          </Button>
          <Button kind="main" onClick={onConfirm}>
            Confirm
          </Button>
        </div>
      </div>
    </Frame>
  );
}

/** Every specialist, as many as a plan can name. */
export function SpecialistPicker({
  heading,
  options,
  inPlan,
  onClose,
  onConfirm,
}: PlanPickerProps<YourPlanSpecialist>) {
  const { count, ids, shown, optionOf } = usePicks(
    { options, inPlan },
    MOST_SPECIALISTS,
  );

  return (
    <PickerShell
      heading={heading}
      title="Specialists"
      note={`Pick up to ${MOST_SPECIALISTS} that fit this board`}
      count={`${count} / ${MOST_SPECIALISTS} picked`}
      told={
        shown ? (
          <>
            <span className="text-white">{shown.name}</span> ·{" "}
            {shown.description} ·{" "}
            <span className={hpTone(shown.hp)}>{hpText(shown.hp)}</span>
          </>
        ) : (
          "Point at a specialist for what it does."
        )
      }
      onClose={onClose}
      onConfirm={() => onConfirm(ids)}
    >
      <ul className="grid grid-cols-4 gap-x-2 gap-y-3 sm:gap-x-3 md:grid-cols-8">
        {options.map(({ id, name, image }) => {
          const { picked, unavailable, button } = optionOf(id);

          return (
            <li key={id}>
              <button
                {...button}
                className="group/option flex w-full flex-col items-center gap-1.5 text-center aria-disabled:cursor-not-allowed"
              >
                <span
                  className={`relative block aspect-square w-full border bg-linear-to-b from-row-dim to-hull ${
                    picked
                      ? PICKED.yours.lit
                      : "border-edge group-hover/option:border-edge-bright"
                  } ${unavailable ? "opacity-40" : ""}`}
                >
                  <Artwork
                    src={image}
                    alt=""
                    width={324}
                    height={338}
                    sizes="8rem"
                    boxed
                    className="size-full object-cover object-[50%_20%]"
                  />
                  {picked && <Tick side="yours" large />}
                </span>
                <span className="text-sm leading-tight text-text-dim group-aria-pressed/option:text-white sm:text-base sm:leading-tight">
                  {shortSpecialistName(name)}
                  <span className="sr-only"> Specialist</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </PickerShell>
  );
}

type LineupPickerProps = PlanPickerProps<YourPlanLineup> & {
  /** The units' names in the game's order, which the rows and columns keep. */
  order: string[];
};

/** Every starting lineup, as many as a plan can name. */
export function LineupPicker({
  heading,
  options,
  order,
  inPlan,
  onClose,
  onConfirm,
}: LineupPickerProps) {
  const { count, ids, shown, optionOf } = usePicks(
    { options, inPlan },
    MOST_LINEUPS,
  );
  const table = useMemo(() => lineupTable(options, order), [options, order]);

  const tile = ({ id, name, hp, squads }: YourPlanLineup) => {
    const { picked, button } = optionOf(id);

    return (
      <li key={id}>
        <button
          {...button}
          aria-label={`${name}, ${hpText(hp)}`}
          className="relative flex w-full justify-center border border-edge/70 bg-void p-1.5 hover:border-edge-bright aria-disabled:cursor-not-allowed aria-disabled:border-edge/70 aria-disabled:opacity-40 aria-pressed:border-edge-bright aria-pressed:bg-signal-deep/50"
        >
          <LineupSquads squads={squads} />
          {picked && <Tick side="yours" large />}
        </button>
      </li>
    );
  };

  return (
    <PickerShell
      heading={heading}
      title="Starting Lineups"
      note={`Pick up to ${MOST_LINEUPS} that work with your plan · HP for 1v1`}
      count={`${count} / ${MOST_LINEUPS} picked`}
      told={
        shown ? (
          <>
            <span className="text-white">{shown.name}</span> ·{" "}
            <span className={hpTone(shown.hp)}>{hpText(shown.hp)}</span>
          </>
        ) : (
          "Point at a lineup for its squads."
        )
      }
      onClose={onClose}
      onConfirm={() => onConfirm(ids)}
    >
      {/*
       * A row for each unit a lineup opens with and a column for each unit
       * that goes with one, so a lineup is found by its row and then along
       * it. Where there is no room for the columns, a row's lineups stand
       * under its name, three abreast.
       */}
      <div className="@container">
        <div
          style={{ "--across": table.columns.length } as CSSProperties}
          className="grid gap-x-1.5 gap-y-3 @[40rem]:grid-cols-[auto_repeat(var(--across),minmax(0,1fr))] @[40rem]:items-center @[40rem]:gap-y-1.5"
        >
          <div
            aria-hidden
            className="hidden text-center text-base text-text-dim @[40rem]:contents"
          >
            <span />
            {table.columns.map((unit) => (
              <span key={unit}>{unit}</span>
            ))}
          </div>
          {table.rows.map(({ unit, cells }) => (
            <div
              key={unit}
              role="group"
              aria-label={`${unit} lineups`}
              className="grid gap-1.5 @[40rem]:col-span-full @[40rem]:grid-cols-subgrid @[40rem]:items-center"
            >
              <p
                aria-hidden
                className="text-base text-text-dim @[40rem]:pr-2.5"
              >
                {unit}
              </p>
              <ul className="grid grid-cols-3 gap-1.5 @[40rem]:col-[2/-1] @[40rem]:grid-cols-subgrid">
                {cells.map((lineup, at) =>
                  lineup ? (
                    tile(lineup)
                  ) : (
                    <li
                      key={table.columns[at]}
                      aria-hidden
                      className="hidden @[40rem]:block"
                    />
                  ),
                )}
              </ul>
            </div>
          ))}
          {table.rest.length > 0 && (
            <ul className="grid grid-cols-3 gap-1.5 @[40rem]:col-span-full @[40rem]:grid-cols-6">
              {table.rest.map(tile)}
            </ul>
          )}
        </div>
      </div>
    </PickerShell>
  );
}

/** Every Battlefield Power and support card, with no limit to how many. */
export function ReinforcementPicker({
  heading,
  options,
  inPlan,
  onClose,
  onConfirm,
}: PlanPickerProps<YourPlanReinforcement>) {
  const { count, ids, shown, optionOf } = usePicks({ options, inPlan });
  const powers = options.filter(({ category }) => category === "power");
  const support = options.filter(({ category }) => category !== "power");

  const row = (reinforcement: YourPlanReinforcement) => {
    const { picked, button } = optionOf(reinforcement.id);

    return (
      <li key={reinforcement.id}>
        <button
          {...button}
          className="group/option flex w-full items-center gap-2.5 p-1 text-left hover:bg-panel aria-pressed:bg-panel"
        >
          <OptionSquare
            icon={reinforcement.icon}
            art={artOf(reinforcement)}
            side="yours"
            picked={picked}
            asIs
            className="size-10"
          />
          <span className="min-w-0 flex-1 text-base leading-tight text-white">
            {reinforcement.name}
          </span>
          <Price cost={reinforcement.cost} />
        </button>
      </li>
    );
  };

  return (
    <PickerShell
      heading={heading}
      title="Powers and Support Cards"
      note="Any number: the game offers them at random"
      count={`${count} picked`}
      told={
        shown ? (
          <>
            <span className="text-white">{shown.name}</span> ·{" "}
            {shown.description}
          </>
        ) : (
          "Point at a card for what it does."
        )
      }
      onClose={onClose}
      onConfirm={() => onConfirm(ids)}
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[2fr_1fr] lg:grid-cols-[3fr_1fr]">
        <div role="group" aria-label="Battlefield Powers">
          <p className="mb-1.5 text-base text-text-dim">Battlefield Powers</p>
          <ul className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {powers.map(row)}
          </ul>
        </div>
        <div role="group" aria-label="Supply and Support">
          <p className="mb-1.5 text-base text-text-dim">Supply and Support</p>
          <ul className="grid gap-y-1">{support.map(row)}</ul>
        </div>
      </div>
    </PickerShell>
  );
}
