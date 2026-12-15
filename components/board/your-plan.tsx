import {
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { OptionSquare } from "@/components/board/board-option";
import { BoardPicker, Opener, Price } from "@/components/board/board-picker";
import { hpTone, signed } from "@/components/openings/hp-change";
import { Artwork } from "@/components/ui/artwork";
import { Frame } from "@/components/ui/frame";
import { CheckIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import type {
  YourPlanReinforcement,
  YourPlanLineup,
  YourPlanSpecialist,
} from "@/lib/board/boards";
import { lineupTable } from "@/lib/board/lineup-table";
import { MOST_SPECIALISTS, type YourPlan } from "@/lib/board/placement";

/** The three lists of Your Plan, each with a list to pick from. */
type Part = keyof YourPlan;

/** Where a list opens: over the panel, which lies under the board. */
const OVER = "bottom-[calc(100%+0.375rem)]";

/** What a specialist or a lineup does to the starting HP, in words. */
function hpText(value: number): string {
  return value === 0 ? "No change to HP" : `${signed(value)} HP`;
}

/** A specialist goes by its first name where every name ends the same. */
function shortName(name: string): string {
  return name.replace(/ Specialist$/, "");
}

/** A power is drawn as its sign, a support card as its picture. */
function artOf({ glyph }: YourPlanReinforcement) {
  return glyph ? "glyph" : "picture";
}

/** The mark on what is picked in a list. */
function Tick() {
  return (
    <span className="absolute right-0 bottom-0 grid size-4 place-items-center bg-edge-bright text-void">
      <CheckIcon className="size-3" />
    </span>
  );
}

type SquadsProps = Pick<YourPlanLineup, "squads"> & {
  /** Set where the two share the room there is, up to their full size. */
  fit?: boolean;
};

/** The two units of a starting lineup, each with how many squads of it. */
function Squads({ squads, fit = false }: SquadsProps) {
  return (
    <span className={`flex gap-1.5 ${fit ? "w-full max-w-23.5" : ""}`}>
      {squads.map(({ unit, thumbnail, count }) => (
        <span
          key={unit}
          className={`relative block ${fit ? "min-w-0 flex-1" : "shrink-0"}`}
        >
          <Artwork
            src={thumbnail}
            alt=""
            width={174}
            height={174}
            unoptimized
            boxed
            className={`border border-edge bg-void object-cover ${
              fit ? "aspect-square w-full" : "size-11"
            }`}
          />
          <span
            aria-hidden
            className="absolute right-px bottom-px bg-void/90 px-1 font-display text-[0.6rem] leading-tight text-white"
          >
            {count}×
          </span>
        </span>
      ))}
    </span>
  );
}

type PickedProps = {
  name: string;
  /** What it does, in plain words, for a screen reader. */
  description: string;
  /** What its tooltip says, where that is more than the description. */
  about?: ReactNode;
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
  onTakeOff,
  children,
}: PickedProps) {
  const told = useId();

  return (
    <Tooltip
      title={name}
      content={about ?? description}
      placement="above"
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

type GroupProps = {
  label: string;
  note?: string;
  children: ReactNode;
};

function Group({ label, note, children }: GroupProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <h3 className="font-display text-xs tracking-wide text-ice uppercase">
        {label}
        {note && (
          <span className="ml-2 font-sans text-sm tracking-normal text-text-dim normal-case">
            {note}
          </span>
        )}
      </h3>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

type ToldProps = {
  /** The height of the longest thing it has to say, on each width of screen. */
  room: string;
  children: ReactNode;
};

/**
 * The line under a list: what the pointer is on, or what to do to find out.
 * It keeps room for the longest it can say. A list opens upwards from its
 * foot, so one that grew would push its own top off the screen.
 */
function Told({ room, children }: ToldProps) {
  return (
    <p
      aria-live="polite"
      className={`mt-2 box-content border-t border-edge/50 pt-2 text-base text-text-dim ${room}`}
    >
      {children}
    </p>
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
};

/**
 * What a player means to open and play the board with: the specialists that
 * fit it, the starting lineups that work with it, and the powers and support
 * cards to take. Each list shows what is in it, then a plus that opens all
 * there is. It goes with the board, in its link.
 */
export function YourPlanPanel({
  yourPlan,
  specialists,
  lineups,
  order,
  reinforcements,
  onChange,
}: YourPlanPanelProps) {
  const [open, setOpen] = useState<Part>();
  // What the pointer is on in the list that is open, by its id.
  const [shown, setShown] = useState<string>();
  const specialistsOpener = useRef<HTMLButtonElement>(null);
  const lineupsOpener = useRef<HTMLButtonElement>(null);
  const cardsOpener = useRef<HTMLButtonElement>(null);

  function toggle(part: Part) {
    setShown(undefined);
    setOpen(open === part ? undefined : part);
  }

  function close() {
    setShown(undefined);
    setOpen(undefined);
  }

  /** Puts one thing in a list of Your Plan, or takes it out. */
  function pick(part: Part, id: string) {
    const list = yourPlan[part];

    onChange({
      ...yourPlan,
      [part]: list.includes(id)
        ? list.filter((other) => other !== id)
        : [...list, id],
    });
  }

  /** What every thing in a list answers the pointer and the keyboard with. */
  const shows = (id: string) => ({
    onPointerEnter: () => setShown(id),
    onFocus: () => setShown(id),
  });

  const isFull = yourPlan.specialists.length >= MOST_SPECIALISTS;
  const powers = reinforcements.filter(({ category }) => category === "power");
  const support = reinforcements.filter(({ category }) => category !== "power");

  const table = useMemo(() => lineupTable(lineups, order), [lineups, order]);

  const shownSpecialist = specialists.find(({ id }) => id === shown);
  const shownLineup = lineups.find(({ id }) => id === shown);
  const shownReinforcement = reinforcements.find(({ id }) => id === shown);

  const lineupTile = ({ id, name, hp, squads }: YourPlanLineup) => (
    <li key={id}>
      <button
        type="button"
        aria-pressed={yourPlan.lineups.includes(id)}
        aria-label={`${name}, ${hpText(hp)}`}
        onClick={() => pick("lineups", id)}
        {...shows(id)}
        className="relative flex w-full justify-center border border-edge/70 bg-void p-1.5 hover:border-edge-bright aria-pressed:border-edge-bright aria-pressed:bg-signal-deep/50"
      >
        <Squads squads={squads} fit />
        {yourPlan.lineups.includes(id) && <Tick />}
      </button>
    </li>
  );

  const reinforcementRow = (reinforcement: YourPlanReinforcement) => (
    <li key={reinforcement.id}>
      <button
        type="button"
        aria-pressed={yourPlan.reinforcements.includes(reinforcement.id)}
        onClick={() => pick("reinforcements", reinforcement.id)}
        {...shows(reinforcement.id)}
        className="group/option flex w-full items-center gap-2.5 p-1 text-left hover:bg-panel aria-pressed:bg-panel"
      >
        <OptionSquare
          icon={reinforcement.icon}
          art={artOf(reinforcement)}
          side="yours"
          picked={yourPlan.reinforcements.includes(reinforcement.id)}
          asIs
        />
        <span className="min-w-0 flex-1 text-base leading-tight text-white">
          {reinforcement.name}
        </span>
        <Price cost={reinforcement.cost} />
      </button>
    </li>
  );

  return (
    // A list opens from here over the board, so while one is open this is
    // drawn over the board and what stands on it, though still under the pill.
    <Frame className="p-4 has-[[role=dialog]]:z-45">
      <section aria-label="Your Plan" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="font-display text-sm tracking-wide text-white uppercase">
            Your Plan
          </h2>
          <p className="text-sm text-text-dim">
            Travels in the board&apos;s link, with everything on the board
          </p>
        </div>

        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <Group label="Your Specialists" note={`up to ${MOST_SPECIALISTS}`}>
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
                  // Its square goes with it, so focus goes to the plus.
                  onTakeOff={() => {
                    pick("specialists", id);
                    specialistsOpener.current?.focus();
                  }}
                >
                  <Artwork
                    src={icon}
                    alt=""
                    width={128}
                    height={128}
                    unoptimized
                    boxed
                    className="size-14 border border-edge-bright object-cover shadow-[0_0_0.5rem_rgb(136_176_236/0.5)]"
                  />
                </Picked>
              ))}
            <Opener
              ref={specialistsOpener}
              label="Add a specialist"
              open={open === "specialists"}
              onClick={() => toggle("specialists")}
              large
            />
          </Group>

          <Group label="Your Starting Lineups" note="as many as fit">
            {lineups
              .filter(({ id }) => yourPlan.lineups.includes(id))
              .map(({ id, name, hp, squads }) => (
                <Picked
                  key={id}
                  name={name}
                  description={hpText(hp)}
                  about={<p className={hpTone(hp)}>{hpText(hp)}</p>}
                  onTakeOff={() => {
                    pick("lineups", id);
                    lineupsOpener.current?.focus();
                  }}
                >
                  <span className="block border border-edge/70 bg-void p-1.5">
                    <Squads squads={squads} />
                  </span>
                </Picked>
              ))}
            <Opener
              ref={lineupsOpener}
              label="Add a starting lineup"
              open={open === "lineups"}
              onClick={() => toggle("lineups")}
              large
            />
          </Group>

          <Group label="Your Powers and Support Cards">
            {reinforcements
              .filter(({ id }) => yourPlan.reinforcements.includes(id))
              .map((reinforcement) => (
                <Picked
                  key={reinforcement.id}
                  name={reinforcement.name}
                  description={reinforcement.description}
                  onTakeOff={() => {
                    pick("reinforcements", reinforcement.id);
                    cardsOpener.current?.focus();
                  }}
                >
                  <OptionSquare
                    icon={reinforcement.icon}
                    art={artOf(reinforcement)}
                    side="yours"
                    picked={false}
                    asIs
                    className="size-14"
                  />
                </Picked>
              ))}
            <Opener
              ref={cardsOpener}
              label="Add a power or support card"
              open={open === "reinforcements"}
              onClick={() => toggle("reinforcements")}
              large
            />
          </Group>
        </div>

        <p className="text-sm text-text-dim">
          Items, unit cards and army upgrades go on the squad or the army they
          are for, on the board. Point at anything here for what it does. Pick
          it and press Delete to take it off, or untick it in its list.
        </p>
      </section>

      <BoardPicker
        label="Your Specialists"
        note={`Pick every one that fits · up to ${MOST_SPECIALISTS}`}
        open={open === "specialists"}
        onClose={close}
        returnTo={specialistsOpener}
        place={`${OVER} left-0`}
        className="w-[34rem]"
        footer={
          <Told room="min-h-[3lh] sm:min-h-[2lh]">
            {shownSpecialist ? (
              <>
                <span className="text-white">{shownSpecialist.name}</span> ·{" "}
                {shownSpecialist.description} ·{" "}
                <span className={hpTone(shownSpecialist.hp)}>
                  {hpText(shownSpecialist.hp)}
                </span>
              </>
            ) : (
              "Point at a specialist for what it does."
            )}
          </Told>
        }
      >
        <ul className="grid grid-cols-4 gap-1 sm:grid-cols-8">
          {specialists.map(({ id, name, icon }) => {
            const picked = yourPlan.specialists.includes(id);
            const unavailable = isFull && !picked;

            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={picked}
                  aria-disabled={unavailable}
                  onClick={
                    unavailable ? undefined : () => pick("specialists", id)
                  }
                  {...shows(id)}
                  className="group/option flex w-full flex-col items-center gap-1 p-1 text-center hover:bg-panel aria-disabled:cursor-not-allowed aria-pressed:bg-panel"
                >
                  <span
                    className={`relative block aspect-square w-full border ${
                      picked
                        ? "border-edge-bright shadow-[0_0_0.5rem_rgb(136_176_236/0.7)]"
                        : "border-edge group-hover/option:border-edge-bright"
                    } ${unavailable ? "opacity-40" : ""}`}
                  >
                    <Artwork
                      src={icon}
                      alt=""
                      width={128}
                      height={128}
                      unoptimized
                      boxed
                      className="size-full object-cover"
                    />
                    {picked && <Tick />}
                  </span>
                  <span className="text-[0.8rem] leading-tight text-text-dim group-aria-pressed/option:text-white">
                    {shortName(name)}
                    <span className="sr-only"> Specialist</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </BoardPicker>

      <BoardPicker
        label="Your Starting Lineups"
        note="Pick every one that works with your plan · HP for 1v1"
        open={open === "lineups"}
        onClose={close}
        returnTo={lineupsOpener}
        place={`${OVER} left-0`}
        className="w-[54rem]"
        footer={
          <Told room="min-h-[1lh]">
            {shownLineup ? (
              <>
                <span className="text-white">{shownLineup.name}</span> ·{" "}
                <span className={hpTone(shownLineup.hp)}>
                  {hpText(shownLineup.hp)}
                </span>
              </>
            ) : (
              "Point at a lineup for its squads."
            )}
          </Told>
        }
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
              className="hidden text-center text-sm text-text-dim @[40rem]:contents"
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
                  className="text-sm text-text-dim @[40rem]:pr-1.5"
                >
                  {unit}
                </p>
                <ul className="grid grid-cols-3 gap-1.5 @[40rem]:col-[2/-1] @[40rem]:grid-cols-subgrid">
                  {cells.map((lineup, at) =>
                    lineup ? (
                      lineupTile(lineup)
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
                {table.rest.map(lineupTile)}
              </ul>
            )}
          </div>
        </div>
      </BoardPicker>

      <BoardPicker
        label="Add a Power or Support Card"
        note="For your plan: the game offers them at random"
        open={open === "reinforcements"}
        onClose={close}
        returnTo={cardsOpener}
        place={`${OVER} right-0`}
        className="w-[46rem]"
        footer={
          <Told room="min-h-[5lh] sm:min-h-[3lh] lg:min-h-[2lh]">
            {shownReinforcement ? (
              <>
                <span className="text-white">{shownReinforcement.name}</span> ·{" "}
                {shownReinforcement.description}
              </>
            ) : (
              "Point at a card for what it does."
            )}
          </Told>
        }
      >
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-[2fr_1fr]">
          <div role="group" aria-label="Battlefield Powers">
            <p className="mb-1 text-sm text-text-dim">Battlefield Powers</p>
            <ul className="grid gap-0.5 sm:grid-cols-2">
              {powers.map(reinforcementRow)}
            </ul>
          </div>
          <div role="group" aria-label="Supply and Support">
            <p className="mb-1 text-sm text-text-dim">Supply and Support</p>
            <ul className="grid gap-0.5">{support.map(reinforcementRow)}</ul>
          </div>
        </div>
      </BoardPicker>
    </Frame>
  );
}
