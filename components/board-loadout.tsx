import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { BoardOption, OptionSquare } from "@/components/board-option";
import { BoardPicker, Price } from "@/components/board-picker";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { StepButton } from "@/components/step-button";
import { Tooltip } from "@/components/tooltip";
import type { BoardUnit } from "@/lib/boards";
import type { Kit, Side } from "@/lib/placement";
import { changesReach } from "@/lib/reach";

type GroupProps = {
  label: string;
  /** Said after the label, in plain letters. */
  note?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
};

/** One kind of thing to set, under its name. */
function Group({ label, note, className = "", ref, children }: GroupProps) {
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={`flex flex-col gap-1 ${className}`}
    >
      <p className="flex items-baseline gap-1.5 font-display text-xs tracking-wide text-text-dim uppercase">
        {label}
        {note}
      </p>
      <div className="flex flex-wrap items-center gap-1">{children}</div>
    </div>
  );
}

type OpenerProps = {
  label: string;
  /** Whether the list it opens is open. */
  open: boolean;
  onClick: () => void;
  ref: Ref<HTMLButtonElement>;
  /** What is in the place already. A plus where there is nothing. */
  children?: ReactNode;
};

/**
 * The square that opens the list of what can go in a place: a plus the size
 * of an option, or the option that is there, which the list can change.
 */
function Opener({ label, open, onClick, ref, children }: OpenerProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={
        children
          ? "group/option block"
          : "grid size-9 shrink-0 place-items-center border border-edge bg-panel/70 text-sky transition-colors hover:border-edge-bright hover:text-white aria-expanded:border-edge-bright aria-expanded:bg-signal-deep aria-expanded:text-white"
      }
    >
      {children ?? <PlusIcon className="size-4" />}
    </button>
  );
}

type BoardLoadoutProps = {
  unit: BoardUnit;
  /** Whose squad it is. */
  side: Side;
  /** The squad's own level and item. */
  level: number;
  /** The highest level there is. */
  highest: number;
  item?: string;
  /** The tech and the cards of every squad of the unit on that side. */
  kit: Kit;
  onLevel: (level: number) => void;
  onItem: (id: string) => void;
  onTech: (id: string) => void;
  onCard: (id: string) => void;
  ref?: Ref<HTMLDivElement>;
};

/**
 * What hangs under the pill of a squad that is picked: its level and its
 * item, and the tech and the cards of its unit. Every tech is there, since a
 * unit has room for only so many. The item and the cards are behind a plus,
 * which opens all the unit can have. A unit that can have none has no plus.
 */
export function BoardLoadout({
  unit,
  side,
  level,
  highest,
  item,
  kit,
  onLevel,
  onItem,
  onTech,
  onCard,
  ref,
}: BoardLoadoutProps) {
  const techsFull = kit.techs.length >= unit.techSlots;
  // Which list is open, and the item in it the pointer or the focus is on.
  const [open, setOpen] = useState<"item" | "cards">();
  const [shown, setShown] = useState<string>();
  const itemOpener = useRef<HTMLButtonElement>(null);
  const cardsOpener = useRef<HTMLButtonElement>(null);
  const cardsGroup = useRef<HTMLDivElement>(null);

  const carried = unit.items.find(({ id }) => id === item);
  const told = unit.items.find(({ id }) => id === shown) ?? carried;
  const taken = unit.cards.filter(({ id }) => kit.cards.includes(id));
  const cardsLeft = unit.cards.length - taken.length;
  const whose = side === "enemy" ? "the enemy's" : "your";

  function toggle(list: "item" | "cards") {
    setOpen(open === list ? undefined : list);
    setShown(undefined);
  }

  // The item's square is drawn anew when an item goes on or comes off, so
  // focus is put back on it once it has been.
  const backToItem = useRef(false);
  useEffect(() => {
    if (!backToItem.current) return;

    backToItem.current = false;
    itemOpener.current?.focus();
  });

  /** One item to a squad: picking one closes the list, and so does taking it off. */
  function pickItem(id: string) {
    onItem(id);
    setOpen(undefined);
    backToItem.current = true;
  }

  const itemSquare = (
    <Opener
      ref={itemOpener}
      label={
        carried ? `${carried.name}: change it or take it off` : "Add an item"
      }
      open={open === "item"}
      onClick={() => toggle("item")}
    >
      {carried && (
        <OptionSquare
          icon={carried.icon}
          art="item"
          side={side}
          picked
          reaches={changesReach(carried.effects)}
          asIs
        />
      )}
    </Opener>
  );

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`${side === "enemy" ? "Enemy " : ""}${unit.name}: level, tech and items`}
      className="pointer-events-auto relative mt-1.5 flex max-w-full flex-wrap gap-x-5 gap-y-2 border border-edge bg-void px-3 pt-2 pb-2.5 shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_0.25rem_0.5rem_rgb(0_0_0/0.45),0_0.75rem_2.5rem_0.25rem_rgb(0_0_0/0.8)]"
    >
      <Group label="Level">
        <StepButton
          label="Lower level"
          disabled={level === 1}
          onClick={() => onLevel(level - 1)}
        >
          <MinusIcon className="size-4" />
        </StepButton>
        <Image
          src={`/ui/level-${level}.png`}
          alt=""
          width={44}
          height={44}
          unoptimized
          className="size-9"
        />
        <output aria-live="polite" className="sr-only">
          Level {level}
        </output>
        <StepButton
          label="Raise level"
          disabled={level === highest}
          onClick={() => onLevel(level + 1)}
        >
          <PlusIcon className="size-4" />
        </StepButton>
      </Group>

      {/* The longest row. On a narrow screen it goes last, on a line of its
          own, and the short ones share the line above it. */}
      <Group
        label="Tech"
        className="max-sm:order-last"
        note={
          <span
            aria-live="polite"
            className="font-sans text-base leading-none tracking-normal text-ice normal-case tabular-nums"
          >
            {kit.techs.length} of {unit.techSlots}
          </span>
        }
      >
        {unit.techs.map((tech) => {
          const pressed = kit.techs.includes(tech.id);

          return (
            <BoardOption
              key={tech.id}
              name={tech.name}
              description={tech.description}
              icon={tech.icon}
              art="tech"
              side={side}
              pressed={pressed}
              unavailable={techsFull && !pressed}
              reaches={changesReach(tech.effects)}
              tip="under"
              onToggle={() => onTech(tech.id)}
            />
          );
        })}
      </Group>

      {unit.items.length > 0 && (
        <Group label="Item">
          {carried ? (
            <Tooltip
              title={carried.name}
              content={carried.description}
              placement="under"
              focusable={false}
              // The tooltip opens where the list does, so it stays away
              // while the list is open.
              className={open === "item" ? "[&>[role=tooltip]]:hidden" : ""}
            >
              {itemSquare}
            </Tooltip>
          ) : (
            itemSquare
          )}
        </Group>
      )}

      {unit.cards.length > 0 && (
        <Group label="Cards" ref={cardsGroup}>
          {taken.map((card) => (
            <BoardOption
              key={card.id}
              name={card.name}
              description={card.description}
              icon={card.icon}
              art={card.glyph ? "glyph" : "picture"}
              side={side}
              pressed
              reaches={changesReach(card.effects)}
              asIs
              tip="under"
              onToggle={() => onCard(card.id)}
            />
          ))}
          {/* The plus is there while a card is left to add. With the last
              one picked it stays until its list is closed. */}
          {(cardsLeft > 0 || open === "cards") && (
            <Opener
              ref={cardsOpener}
              label="Add a card"
              open={open === "cards"}
              onClick={() => toggle("cards")}
            />
          )}
        </Group>
      )}

      <BoardPicker
        label={`Item for this ${unit.name}`}
        note={`One per squad · ${unit.items.length} a ${unit.name} can carry`}
        open={open === "item"}
        onClose={() => setOpen(undefined)}
        returnTo={itemOpener}
        className="w-[32rem]"
        footer={
          <div className="mt-2 flex min-h-14 items-start justify-between gap-4 border-t border-edge/50 pt-2 text-base">
            <p aria-live="polite">
              {told ? (
                <>
                  <span className="text-white">{told.name}</span>{" "}
                  <span className="text-text-dim">· {told.description}</span>
                </>
              ) : (
                <span className="text-text-dim">
                  Point at an item for what it does.
                </span>
              )}
            </p>
            {carried && (
              <button
                type="button"
                onClick={() => pickItem(carried.id)}
                className="shrink-0 text-sky underline-offset-4 hover:underline"
              >
                Take Off
              </button>
            )}
          </div>
        }
      >
        <div className="grid grid-cols-4 gap-1 sm:grid-cols-7">
          {unit.items.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === item}
              onClick={() => pickItem(option.id)}
              onPointerEnter={() => setShown(option.id)}
              onFocus={() => setShown(option.id)}
              className="group/option flex flex-col items-center gap-1 p-1 text-center hover:bg-panel aria-pressed:bg-panel"
            >
              <OptionSquare
                icon={option.icon}
                art="item"
                side={side}
                picked={option.id === item}
                reaches={changesReach(option.effects)}
                asIs
                className="size-11"
              />
              <span className="line-clamp-2 text-[0.8rem] leading-tight text-text-dim group-aria-pressed/option:text-white">
                {option.name}
              </span>
            </button>
          ))}
        </div>
      </BoardPicker>

      <BoardPicker
        label={`${unit.name} Cards`}
        note={`Every ${unit.name} on ${whose} side gets them`}
        open={open === "cards"}
        onClose={() => {
          setOpen(undefined);
          // With every card picked the plus is gone, and focus has to be
          // somewhere: on the last card.
          if (cardsLeft === 0) {
            const squares = cardsGroup.current?.querySelectorAll("button");
            squares?.[taken.length - 1]?.focus();
          }
        }}
        returnTo={cardsOpener}
        className="w-[26rem]"
      >
        <div className="grid gap-1">
          {unit.cards.map((card) => {
            const pressed = kit.cards.includes(card.id);

            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => onCard(card.id)}
                className="group/option flex items-center gap-2.5 p-1 text-left hover:bg-panel aria-pressed:bg-panel"
              >
                <OptionSquare
                  icon={card.icon}
                  art={card.glyph ? "glyph" : "picture"}
                  side={side}
                  picked={pressed}
                  reaches={changesReach(card.effects)}
                  asIs
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-tight text-white">
                    {card.name}
                  </span>
                  <span className="block text-sm text-text-dim">
                    {card.description}
                  </span>
                </span>
                <Price cost={card.cost} />
              </button>
            );
          })}
        </div>
      </BoardPicker>
    </div>
  );
}
