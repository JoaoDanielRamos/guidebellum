"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Swiper from "swiper";
import { A11y, FreeMode, Mousewheel } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";
import { ChevronDownIcon } from "@/components/ui/icons";
import { StepButton } from "@/components/ui/step-button";

type Slide = {
  id: string;
  content: ReactNode;
};

/** Where the row stands: at which end, if any, and whether it moves at all. */
type Reach = {
  start: boolean;
  end: boolean;
  /** Every card fits, so there is nothing to move. */
  still: boolean;
};

type CardCarouselProps = {
  /** What the row holds, to name the buttons that move it. */
  label: string;
  /** Shown above the row, beside its buttons. */
  caption?: ReactNode;
  slides: Slide[];
};

/**
 * One row of cards that is dragged, swiped or stepped sideways. Until the
 * script has run the row scrolls on its own, so the cards past the edge can
 * be reached without it. It never shows a scrollbar: one that came and went
 * as the script started would move the page under the visitor.
 */
export function CardCarousel({ label, caption, slides }: CardCarouselProps) {
  const root = useRef<HTMLDivElement>(null);
  const swiper = useRef<Swiper>(null);
  const [reach, setReach] = useState<Reach>({
    start: true,
    end: false,
    still: false,
  });
  const [isStarted, setIsStarted] = useState(false);

  // Swiper reads the clock as it starts, which a page rendered ahead of time
  // cannot do, so it is started here and not while rendering.
  useEffect(() => {
    if (!root.current) return;

    const read = (row: Swiper) => {
      setReach((was) =>
        was.start === row.isBeginning &&
        was.end === row.isEnd &&
        was.still === row.isLocked
          ? was
          : { start: row.isBeginning, end: row.isEnd, still: row.isLocked },
      );
    };

    // What the row had scrolled by on its own is given up to Swiper.
    root.current.scrollLeft = 0;
    const row = new Swiper(root.current, {
      modules: [A11y, FreeMode, Mousewheel],
      slidesPerView: "auto",
      slidesPerGroupAuto: true,
      freeMode: { enabled: true, momentumBounce: false },
      // Only a sideways scroll moves the row. One up or down is the page's.
      mousewheel: { forceToAxis: true },
      grabCursor: true,
      // The row stays a list, and a link in it is brought into view when it takes the focus.
      a11y: { slideRole: "", slideLabelMessage: "", wrapperLiveRegion: false },
      on: {
        init: (started) => {
          setIsStarted(true);
          read(started);
        },
        progress: read,
        slidesUpdated: read,
        lock: read,
        unlock: read,
      },
    });
    swiper.current = row;

    return () => {
      swiper.current = null;
      row.destroy(true, true);
    };
  }, []);

  // The filters add and remove cards.
  const ids = slides.map((slide) => slide.id).join(" ");
  useEffect(() => {
    swiper.current?.update();
  }, [ids]);

  // The browser fetches a picture as it comes onto the screen, which in a row
  // that moves is too late: a card dragged in fast would arrive bare. So once
  // the row is within a screen of being seen, it asks for the pictures of the
  // cards up to two screens away on either side, ahead of their turn. A hard
  // flick outruns one screen's head start.
  useEffect(() => {
    const row = root.current;
    if (!row) return;

    const ahead = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;

          (target as HTMLImageElement).loading = "eager";
          ahead.unobserve(target);
        }
      },
      { root: row, rootMargin: "0px 200%" },
    );
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;

        near.disconnect();
        for (const img of row.querySelectorAll('img[loading="lazy"]')) {
          ahead.observe(img);
        }
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(row);

    return () => {
      near.disconnect();
      ahead.disconnect();
    };
  }, [ids]);

  return (
    <>
      <div className="mt-3 flex items-end justify-between gap-4">
        <p className="text-text-dim">{caption}</p>
        {!reach.still && (
          <div className="flex shrink-0 gap-2">
            <StepButton
              label={`Previous ${label}`}
              disabled={reach.start}
              onClick={() => swiper.current?.slidePrev()}
            >
              <ChevronDownIcon className="size-3.5 rotate-90" />
            </StepButton>
            <StepButton
              label={`Next ${label}`}
              disabled={reach.end}
              onClick={() => swiper.current?.slideNext()}
            >
              <ChevronDownIcon className="size-3.5 -rotate-90" />
            </StepButton>
          </div>
        )}
      </div>

      {/*
        The row runs from one edge of the screen to the other, past the column
        it is in: its margins take it out there and its padding brings the
        cards back. The first card starts where the column does and the last
        one stops where it ends, and the cards between them show all the way
        out. The 0.375rem is the room each slide keeps around its card.

        Swiper writes classes of its own on this element. What changes here
        is therefore told in an attribute, and the class list is left alone.
      */}
      <div
        ref={root}
        data-started={isStarted ? "" : undefined}
        className="swiper mx-[calc(50%-50vw)]! mt-1.5 px-[calc(50vw-50%-0.375rem)]! [scrollbar-width:none] not-data-started:overflow-x-auto! motion-reduce:[&>.swiper-wrapper]:duration-0! [&::-webkit-scrollbar]:hidden"
      >
        <ul className="swiper-wrapper">
          {slides.map((slide) => (
            // The gap is the slide's own, so the row is laid out the same before Swiper starts.
            // It is on every side, for what a card shows outside its box wherever the row stops.
            <li
              key={slide.id}
              className="swiper-slide flex! h-auto! w-auto! items-end p-1.5"
            >
              {slide.content}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
