import { useId, useRef, useState, type ReactNode, type Ref } from "react";
import { SIDE_HEADING } from "@/components/board/board-look";
import { ArmyPicker } from "@/components/board/planner/army-picker";
import { OptionSquare } from "@/components/board/planner/board-option";
import { LineupSquads } from "@/components/board/planner/lineup-squads";
import {
  LineupPicker,
  ReinforcementPicker,
  SpecialistPicker,
} from "@/components/board/planner/plan-picker";
import { hpText, hpTone } from "@/components/openings/hp-change";
import { Artwork } from "@/components/ui/artwork";
import {
  BoltIcon,
  LevelUpIcon,
  PersonIcon,
  PlusIcon,
  SquadsIcon,
} from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import { RunningNumber } from "@/components/ui/running-number";
import { Tooltip } from "@/components/ui/tooltip";
import type {
  YourPlanReinforcement,
  YourPlanLineup,
  YourPlanSpecialist,
} from "@/lib/board/boards";
import { metresOf, withoutOrphans } from "@/lib/board/army-purchases";
import {
  MOST_LINEUPS,
  MOST_SPECIALISTS,
  SIDES,
  type Army,
  type Side,
  type YourPlan,
} from "@/lib/board/layout";
import { changesReach } from "@/lib/board/reach";
import type { ArmyPurchase } from "@/lib/board/types";
import { artOf } from "@/lib/game/icon-art";

/** The lists of the plan itself, each with a list to pick from. */
type YourPlanPart = keyof YourPlan;

/** What can be open over the page: one of those, or what an army can buy. */
type Opened = YourPlanPart | Side;

/** How wide each of them opens over the page, where there is room. */
const WIDTHS: Record<Opened, string> = {
  specialists: "sm:w-[min(70rem,calc(100vw-3rem))]",
  lineups: "sm:w-[min(63rem,calc(100vw-3rem))]",
  reinforcements: "sm:w-[min(74rem,calc(100vw-3rem))]",
  yours: "sm:w-[min(62rem,calc(100vw-3rem))]",
  enemy: "sm:w-[min(62rem,calc(100vw-3rem))]",
};

/** What each army is called, and the colour of its counts. */
const ARMIES: Record<Side, { name: string; count: string }> = {
  yours: { name: "Your army", count: "bg-edge-bright" },
  enemy: { name: "Enemy army", count: "bg-red-300" },
};

type PickedProps = {
  name: string;
  /** What it does, in plain words, for a screen reader. */
  description: string;
  /** What its tooltip says, where that is more than the description. */
  about?: ReactNode;
  /** Set in every card but the first: its tooltip could run off the screen. */
  atEnd?: boolean;
  onTakeOff: () => void;
  children: ReactNode;
};

/**
 * Something in Your Plan. Its tooltip says what it does. A click picks it,
 * and Delete then takes it off.
 */
function Picked({
  name,
  description,
  about,
  atEnd = false,
  onTakeOff,
  children,
}: PickedProps) {
  const told = useId();

  return (
    <Tooltip
      title={name}
      content={about ?? description}
      placement={atEnd ? "aboveEnd" : "above"}
      focusable={false}
    >
      <button
        type="button"
        aria-label={name}
        aria-describedby={told}
        aria-keyshortcuts="Delete"
        // Not every browser moves focus to a button that is clicked.
        onClick={(event) => event.currentTarget.focus()}
        onKeyDown={(event) => {
          if (event.key !== "Delete" && event.key !== "Backspace") return;

          // The planner takes Delete for the squads picked on the board.
          // Pressed here, it is for this and goes no further.
          event.preventDefault();
          event.stopPropagation();
          onTakeOff();
        }}
        className="block outline-offset-2 outline-sky focus:outline-2"
      >
        {children}
      </button>
      <span id={told} hidden>
        {description}. Delete takes it off.
      </span>
    </Tooltip>
  );
}

type OpensProps = {
  /** Read before the words on it, for a screen reader to tell one from another. */
  of: string;
  open: boolean;
  onClick: () => void;
  ref: Ref<HTMLButtonElement>;
  className?: string;
  children: ReactNode;
};

/** The button at the foot of a card that opens its list over the page. */
function Opens({
  of,
  open,
  onClick,
  ref,
  className = "",
  children,
}: OpensProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={`flex items-center gap-1.5 font-display text-xs uppercase transition-colors hover:text-white pointer-coarse:py-1.5 ${className}`}
    >
      <span className="sr-only">{of}: </span>
      {children}
    </button>
  );
}

type PlanCardProps = {
  icon: ReactNode;
  title: string;
  /** How many are picked, and of how many where there is a limit. */
  count?: string;
  /** What it is for, said while nothing is picked. */
  about: string;
  empty: boolean;
  /** What opens its list, or its lists. */
  foot: ReactNode;
  /** What is picked. */
  children: ReactNode;
};

/**
 * One list of Your Plan as a card: what it is for while it is empty, and what
 * is in it once something is. While a tooltip of its own shows, it is drawn
 * over the cards beside it.
 */
function PlanCard({
  icon,
  title,
  count,
  about,
  empty,
  foot,
  children,
}: PlanCardProps) {
  return (
    <div
      role="group"
      aria-label={title}
      className="relative flex flex-col gap-2.5 border border-edge bg-panel/70 p-3 transition-colors has-[[data-tooltip]:is(:hover,:focus-within,[data-lingering])]:z-20 has-[[aria-haspopup]:hover]:border-edge-bright sm:min-h-36"
    >
      {/* As tall with a title of one line as with one of two, so that what is
          under them is in line from card to card. */}
      <div className="flex items-center gap-2 sm:min-h-8">
        <span className="shrink-0 text-edge-bright *:size-6">{icon}</span>
        <h3 className="font-display text-xs leading-tight text-white uppercase">
          {title}
        </h3>
        {count && (
          <p className="ml-auto text-base leading-none text-text-dim tabular-nums">
            {count}
          </p>
        )}
      </div>
      {empty ? (
        <p className="text-base leading-tight text-text-dim">{about}</p>
      ) : (
        children
      )}
      <div className="mt-auto flex gap-4">{foot}</div>
    </div>
  );
}

/** The squares of what is picked in a card. They lie over its button. */
const PICKS =
  "pointer-events-none relative z-10 flex flex-wrap gap-1.5 *:pointer-events-auto";

/** Makes a button the whole card it is in, for a card with one list. */
const WHOLE_CARD = "text-sky after:absolute after:inset-0";

type ArmyPicksProps = {
  side: Side;
  purchases: ArmyPurchase[];
  /** How many times the army has each purchase, by its id. */
  bought: Army["purchases"];
  onTakeOff: (id: string) => void;
};

/**
 * What one army has bought between rounds that reaches all of it: the
 * reinforcement cards and the tower upgrades. The metres count only what adds
 * range.
 */
function ArmyPicks({ side, purchases, bought, onTakeOff }: ArmyPicksProps) {
  const { label, tone } = SIDE_HEADING[side];
  const { name, count } = ARMIES[side];
  const gain = metresOf(purchases, bought);

  return (
    <div role="group" aria-label={name} className="flex flex-col gap-1">
      <p className={`flex justify-between gap-2 text-sm leading-tight ${tone}`}>
        {label}
        {gain > 0 && (
          <span>
            <RunningNumber value={`+${gain} m`} /> range
          </span>
        )}
      </p>
      <div className={PICKS}>
        {purchases
          .filter(({ id }) => bought[id] > 0)
          .map((purchase) => {
            const times = bought[purchase.id];

            return (
              <Picked
                key={purchase.id}
                name={times > 1 ? `${purchase.name} ×${times}` : purchase.name}
                description={purchase.description}
                atEnd
                onTakeOff={() => onTakeOff(purchase.id)}
              >
                <span className="relative block">
                  <OptionSquare
                    icon={purchase.icon}
                    art={artOf(purchase)}
                    side={side}
                    picked
                    ticked={false}
                    reaches={changesReach(purchase.effects)}
                    asIs
                    className="size-11"
                  />
                  {times > 1 && (
                    <span
                      aria-hidden
                      className={`absolute bottom-0 left-0 grid h-4 min-w-4 place-items-center px-0.5 font-display text-[0.6rem] text-void ${count}`}
                    >
                      {times}
                    </span>
                  )}
                </span>
              </Picked>
            );
          })}
      </div>
    </div>
  );
}

type YourPlanPanelProps = {
  yourPlan: YourPlan;
  /** Every specialist Your Plan can name. */
  specialists: YourPlanSpecialist[];
  /** Every starting lineup. */
  lineups: YourPlanLineup[];
  /** The units' names in the game's order, which the list of lineups keeps. */
  order: string[];
  /** Every Battlefield Power and support card. */
  reinforcements: YourPlanReinforcement[];
  onChange: (yourPlan: YourPlan) => void;
  /** What can be bought for a whole army. */
  purchases: ArmyPurchase[];
  armies: Record<Side, Army>;
  /** Gives an army these purchases in place of the ones it had. */
  onArmy: (side: Side, bought: Army["purchases"]) => void;
};

/**
 * What a player means to open and play the board with: the specialists that
 * fit it, the starting lineups that work with it, the powers and support cards
 * to take, and what the two armies have bought. Each is a card with what is in
 * it, and opens all there is over the page. It goes with the board, in its
 * link.
 */
export function YourPlanPanel({
  yourPlan,
  specialists,
  lineups,
  order,
  reinforcements,
  onChange,
  purchases,
  armies,
  onArmy,
}: YourPlanPanelProps) {
  const [open, setOpen] = useState<Opened>();
  const heading = useId();
  const openers = useRef<Partial<Record<Opened, HTMLButtonElement | null>>>({});

  /** Takes one thing out of a list of Your Plan. */
  function takeOff(part: YourPlanPart, id: string) {
    onChange({
      ...yourPlan,
      [part]: yourPlan[part].filter((other) => other !== id),
    });
    // Its square goes with it, so focus goes to what opens the list.
    openers.current[part]?.focus();
  }

  /** Takes an upgrade from an army. A II bought after it goes with it. */
  function takeFrom(side: Side, id: string) {
    onArmy(side, withoutOrphans({ ...armies[side].purchases, [id]: 0 }));
    openers.current[side]?.focus();
  }

  const countOf = (side: Side) =>
    purchases.filter(({ id }) => armies[side].purchases[id] > 0).length;
  const upgrades = countOf("yours") + countOf("enemy");

  /** What opens a list of the plan itself: its whole card does. */
  const opens = (part: YourPlanPart, title: string) => (
    <Opens
      of={title}
      open={open === part}
      onClick={() => setOpen(part)}
      ref={(button) => {
        openers.current[part] = button;
      }}
      className={WHOLE_CARD}
    >
      {yourPlan[part].length > 0 ? (
        "Change"
      ) : (
        <>
          <PlusIcon className="size-3" />
          Add
        </>
      )}
    </Opens>
  );

  /** What the list that is open is handed, whichever it is. */
  const pickerOf = (part: YourPlanPart) => ({
    heading,
    inPlan: yourPlan[part],
    onClose: () => setOpen(undefined),
    onConfirm: (ids: string[]) => {
      setOpen(undefined);
      onChange({ ...yourPlan, [part]: ids });
    },
  });

  return (
    // No frame around them: each card is a box already.
    <section aria-label="Your Plan" className="flex flex-col gap-2.5 pt-2">
      <h2 className="font-display text-sm tracking-wide text-white uppercase">
        Your Plan
      </h2>

      <div className="grid gap-2.5 sm:grid-cols-2 min-[72rem]:grid-cols-4">
        <PlanCard
          icon={<PersonIcon />}
          title="Specialists"
          count={`${yourPlan.specialists.length}/${MOST_SPECIALISTS}`}
          about="Who you would open with."
          empty={yourPlan.specialists.length === 0}
          foot={opens("specialists", "Specialists")}
        >
          <div className={PICKS}>
            {specialists
              .filter(({ id }) => yourPlan.specialists.includes(id))
              .map(({ id, name, description, icon, hp }) => (
                <Picked
                  key={id}
                  name={name}
                  description={description}
                  about={
                    <>
                      <p>{description}</p>
                      <p className={hpTone(hp)}>{hpText(hp)}</p>
                    </>
                  }
                  onTakeOff={() => takeOff("specialists", id)}
                >
                  <Artwork
                    src={icon}
                    alt=""
                    width={128}
                    height={128}
                    unoptimized
                    boxed
                    className="size-11 border border-edge-bright object-cover shadow-[0_0_0.5rem_rgb(136_176_236/0.5)]"
                  />
                </Picked>
              ))}
          </div>
        </PlanCard>

        <PlanCard
          icon={<SquadsIcon />}
          title="Starting Lineups"
          count={`${yourPlan.lineups.length}/${MOST_LINEUPS}`}
          about="The squads you would start with."
          empty={yourPlan.lineups.length === 0}
          foot={opens("lineups", "Starting Lineups")}
        >
          <div
            className={`${PICKS} sm:grid sm:grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] max-sm:*:w-21`}
          >
            {lineups
              .filter(({ id }) => yourPlan.lineups.includes(id))
              .map(({ id, name, hp, squads }) => (
                <Picked
                  key={id}
                  name={name}
                  description={hpText(hp)}
                  about={<p className={hpTone(hp)}>{hpText(hp)}</p>}
                  atEnd
                  onTakeOff={() => takeOff("lineups", id)}
                >
                  <span className="block border border-edge/70 bg-void p-1">
                    <LineupSquads squads={squads} />
                  </span>
                </Picked>
              ))}
          </div>
        </PlanCard>

        <PlanCard
          icon={<BoltIcon />}
          title="Powers and Cards"
          count={
            yourPlan.reinforcements.length > 0
              ? `${yourPlan.reinforcements.length}`
              : undefined
          }
          about="What to take when it is offered."
          empty={yourPlan.reinforcements.length === 0}
          foot={opens("reinforcements", "Powers and Cards")}
        >
          <div className={PICKS}>
            {reinforcements
              .filter(({ id }) => yourPlan.reinforcements.includes(id))
              .map((reinforcement) => (
                <Picked
                  key={reinforcement.id}
                  name={reinforcement.name}
                  description={reinforcement.description}
                  atEnd
                  onTakeOff={() => takeOff("reinforcements", reinforcement.id)}
                >
                  <OptionSquare
                    icon={reinforcement.icon}
                    art={artOf(reinforcement)}
                    side="yours"
                    picked
                    ticked={false}
                    asIs
                    className="size-11"
                  />
                </Picked>
              ))}
          </div>
        </PlanCard>

        <PlanCard
          icon={<LevelUpIcon />}
          title="Army Upgrades"
          count={upgrades > 0 ? `${upgrades}` : undefined}
          about="What each army has bought."
          empty={upgrades === 0}
          foot={SIDES.map((side) => (
            <Opens
              key={side}
              of="Army Upgrades"
              open={open === side}
              onClick={() => setOpen(side)}
              ref={(button) => {
                openers.current[side] = button;
              }}
              className={side === "enemy" ? "text-red-300" : "text-sky"}
            >
              <PlusIcon className="size-3" />
              {SIDE_HEADING[side].label}
            </Opens>
          ))}
        >
          {SIDES.filter((side) => countOf(side) > 0).map((side) => (
            <ArmyPicks
              key={side}
              side={side}
              purchases={purchases}
              bought={armies[side].purchases}
              onTakeOff={(id) => takeFrom(side, id)}
            />
          ))}
        </PlanCard>
      </div>

      <Modal
        open={open !== undefined}
        onClose={() => setOpen(undefined)}
        labelledBy={heading}
        className={`h-dvh max-h-none w-dvw max-w-none sm:m-auto sm:h-fit ${open ? WIDTHS[open] : ""}`}
      >
        {open === "specialists" && (
          <SpecialistPicker options={specialists} {...pickerOf(open)} />
        )}
        {open === "lineups" && (
          <LineupPicker options={lineups} order={order} {...pickerOf(open)} />
        )}
        {open === "reinforcements" && (
          <ReinforcementPicker options={reinforcements} {...pickerOf(open)} />
        )}
        {(open === "yours" || open === "enemy") && (
          <ArmyPicker
            heading={heading}
            side={open}
            purchases={purchases}
            bought={armies[open].purchases}
            onClose={() => setOpen(undefined)}
            onConfirm={(bought) => {
              setOpen(undefined);
              onArmy(open, bought);
            }}
          />
        )}
      </Modal>
    </section>
  );
}
