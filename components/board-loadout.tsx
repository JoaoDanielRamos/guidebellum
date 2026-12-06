import Image from "next/image";
import type { ReactNode, Ref } from "react";
import { BoardOption } from "@/components/board-option";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { StepButton } from "@/components/step-button";
import type { BoardUnit } from "@/lib/boards";
import type { Kit, Side } from "@/lib/placement";
import { changesReach } from "@/lib/reach";

type GroupProps = {
  label: string;
  /** Said after the label, in plain letters. */
  note?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** One kind of thing to set, under its name. */
function Group({ label, note, className = "", children }: GroupProps) {
  return (
    <div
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
 * unit has room for only so many. Of the items and the cards, only the ones
 * that change how far the unit reaches are.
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
          {unit.items.map((option) => (
            <BoardOption
              key={option.id}
              name={option.name}
              description={option.description}
              icon={option.icon}
              art="item"
              side={side}
              pressed={option.id === item}
              tip="under"
              onToggle={() => onItem(option.id)}
            />
          ))}
        </Group>
      )}

      {unit.cards.length > 0 && (
        <Group label="Cards">
          {unit.cards.map((card) => (
            <BoardOption
              key={card.id}
              name={card.name}
              description={card.description}
              icon={card.icon}
              art={card.glyph ? "glyph" : "picture"}
              side={side}
              pressed={kit.cards.includes(card.id)}
              tip="under"
              onToggle={() => onCard(card.id)}
            />
          ))}
        </Group>
      )}
    </div>
  );
}
