"use client";

import { useLayoutEffect, useRef } from "react";

/** How long a number takes to reach its new value, in milliseconds. */
const DURATION = 500;

/** The first number in a text, with its sign. The site writes a minus as "−". */
const NUMBER = /([+−-]?)(\d+(?:\.\d+)?)/;

/** A text taken apart around its number. */
type Reading = {
  before: string;
  after: string;
  value: number;
  /** How many decimals the number is written with. */
  places: number;
  /** Written as a change, with a plus on what is above zero. */
  signed: boolean;
};

function read(text: string): Reading | undefined {
  const found = NUMBER.exec(text);
  if (!found) return undefined;

  const [whole, sign, digits] = found;

  return {
    before: text.slice(0, found.index),
    after: text.slice(found.index + whole.length),
    value: Number(digits) * (sign === "−" || sign === "-" ? -1 : 1),
    places: digits.split(".")[1]?.length ?? 0,
    signed: sign === "+" || sign === "−",
  };
}

function write(value: number, { before, after, places, signed }: Reading) {
  const digits = Math.abs(value).toFixed(places);
  const minus = signed ? "−" : "-";
  const plus = signed ? "+" : "";
  const sign = Number(digits) === 0 ? "" : value < 0 ? minus : plus;

  return before + sign + digits + after;
}

type RunningNumberProps = {
  /** A number, or a text with one in it, as in "140m" or "+300 HP". */
  value: number | string;
  /** For the number that is seen. */
  className?: string;
};

/**
 * A number that runs to its new value when it changes, and is lit while it
 * does, as a counter in a game. It stands still when it is first shown, and
 * for a visitor who asked for less motion. A text with no number in it is
 * swapped at once.
 */
export function RunningNumber({ value, className = "" }: RunningNumberProps) {
  const text = String(value);
  const seen = useRef<HTMLSpanElement>(null);
  /** Where the number on screen stands, which is short of the value while it runs. */
  const standing = useRef<Reading | undefined>(undefined);

  // Before the screen is drawn, so that the new value is never seen ahead of the run to it.
  useLayoutEffect(() => {
    const element = seen.current;
    const from = standing.current;
    const to = read(text);
    standing.current = to;

    if (!element || !from || !to || from.value === to.value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // On the way, the number is written as the fuller of the two is.
    const way: Reading = {
      ...to,
      places: Math.max(from.places, to.places),
      signed: from.signed || to.signed,
    };
    const start = performance.now();
    let frame = 0;

    const step = (now: number) => {
      // A frame is stamped with the time it began, which can be before the run did.
      const progress = Math.min(1, Math.max(0, (now - start) / DURATION));

      if (progress === 1) {
        standing.current = to;
        element.textContent = text;
        delete element.dataset.run;
        return;
      }

      // Fast at first, then settling.
      const eased = 1 - (1 - progress) ** 3;
      const at = from.value + (to.value - from.value) * eased;

      standing.current = { ...way, value: at };
      element.textContent = write(at, way);
      frame = requestAnimationFrame(step);
    };

    element.dataset.run = to.value > from.value ? "up" : "down";
    step(start);

    // A value that changes again on the way is run to from where the number stands.
    return () => {
      cancelAnimationFrame(frame);
      delete element.dataset.run;
    };
  }, [text]);

  return (
    <>
      {/*
        The number on screen passes through others on its way, so it is kept
        from a screen reader, which is given the value itself here, once.
      */}
      <span className="sr-only select-none">{text}</span>
      <span
        ref={seen}
        aria-hidden="true"
        className={`tabular-nums transition-[text-shadow,filter] duration-300 data-run:text-shadow-[0_0_0.5em_currentColor] motion-reduce:transition-none ${className}`}
      >
        {text}
      </span>
    </>
  );
}
