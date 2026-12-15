import type { ReactNode } from "react";
import { HpChange, hpTone } from "@/components/openings/hp-change";
import { HpTotal } from "@/components/openings/hp-total";
import { SpecialistGifts } from "@/components/openings/specialist-gifts";
import { SquadPicture } from "@/components/openings/squad-picture";
import { Artwork } from "@/components/ui/artwork";
import { frameStyles } from "@/components/ui/frame";
import { RunningNumber } from "@/components/ui/running-number";
import type {
  Mode,
  OpeningLineup,
  OpeningSpecialist,
} from "@/lib/game/openings";

/*
 * The game's blueprint paper, behind the description. The game has it as a
 * tile, which comes out soft at this size, so the lines are drawn here at the
 * tile's own spacing: a faint one every 16 pixels, a clearer one every 64.
 */
const BLUEPRINT =
  "bg-[linear-gradient(rgb(136_176_236/0.1)_1px,transparent_1px),linear-gradient(90deg,rgb(136_176_236/0.1)_1px,transparent_1px),linear-gradient(rgb(136_176_236/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(136_176_236/0.035)_1px,transparent_1px)] bg-size-[4rem_4rem,4rem_4rem,1rem_1rem,1rem_1rem]";

// The pane of the art leans the way the header's slices of unit art do. The
// outer shape is its bright edge, the inner one the picture.
const SLANT = "[clip-path:polygon(0_0,100%_0,84%_100%,0_100%)]";
const SLANT_INSIDE =
  "[clip-path:polygon(0_0,calc(100%-2px)_0,calc(84%-2px)_100%,0_100%)]";

/*
 * Where the four parts of the panel go. On a phone they follow one another.
 * From there up the description stands beside the art, and on a wide screen
 * the HP does too, with the art down the whole side of the panel.
 */
const PLACES =
  "grid [grid-template-areas:'art'_'about'_'total'_'sum'] sm:grid-cols-[auto_minmax(0,1fr)] sm:[grid-template-areas:'art_about'_'total_total'_'sum_sum'] lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.1fr)] lg:[grid-template-areas:'art_about_total'_'art_sum_sum']";

const SIGN = "font-display text-xl/9 text-text-dim";

/** One number of the sum, under what it is. */
function Term({
  label,
  tone = "text-white",
  children,
}: {
  label: string;
  tone?: string;
  children: ReactNode;
}) {
  return (
    <span className="flex flex-col">
      <span className="text-base leading-tight whitespace-nowrap text-text-dim">
        {label}
      </span>
      <span className={`text-2xl/9 font-semibold tabular-nums ${tone}`}>
        {children}
      </span>
    </span>
  );
}

/** What lies behind the panel: a glow where the art is, and the blueprint paper. */
function Backdrop() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-px -z-1 overflow-hidden [clip-path:var(--shape)]"
    >
      <span className="absolute inset-0 bg-[radial-gradient(40%_90%_at_24%_50%,rgb(56_105_177/0.32),transparent_75%)]" />
      <span
        className={`absolute inset-y-0 left-50 hidden w-160 mask-r-from-15% mask-r-to-85% lg:block ${BLUEPRINT}`}
      />
    </span>
  );
}

/** The slanted pane that holds the specialist's art, with its bright edge. */
function ArtPane({
  pane,
  children,
}: {
  /** What is in the pane and cut to its slant. */
  pane?: ReactNode;
  /** What stands over the pane, clear of the cut. */
  children?: ReactNode;
}) {
  return (
    <div className="relative m-px min-h-[372px] w-[293px] max-w-[calc(100%-2px)] [grid-area:art]">
      <span
        aria-hidden="true"
        className={`absolute inset-0 bg-edge-bright ${SLANT}`}
      />
      <span
        className={`absolute inset-0 overflow-hidden bg-panel ${SLANT_INSIDE}`}
      >
        {pane}
      </span>
      {children}
    </div>
  );
}

type OpeningPanelProps = {
  specialist: OpeningSpecialist;
  lineup: OpeningLineup;
  mode: Mode;
  /** The HP of the mode before the picks change it. */
  base: number;
  total: number;
  /** How the total stands against the other picks: shown under it. */
  children: ReactNode;
};

/**
 * The opening as it is picked: the specialist with what it does, the lineup,
 * and the HP the two start a match on, with the sum that gives it.
 */
export function OpeningPanel({
  specialist,
  lineup,
  mode,
  base,
  total,
  children,
}: OpeningPanelProps) {
  return (
    <section
      aria-label="Your opening"
      className={`${frameStyles()} mt-5 ${PLACES}`}
    >
      <Backdrop />

      {/*
        The specialist's card art, whole and at its own size: the game has no
        larger copy, and enlarged it turns soft, so its lengths are in pixels.
        The frame drawn into the art is left outside the pane: its notched top,
        its line down the left and its ticks down the right. The art ends in
        the pane's own navy, which carries on below it under the name.
      */}
      <ArtPane
        pane={
          <>
            <Artwork
              src={specialist.image}
              alt=""
              width={324}
              height={338}
              sizes="324px"
              quality={90}
              preload
              className="absolute -top-[38px] -left-[5px] h-[338px] w-[324px] max-w-none"
            />
            <span className="absolute inset-x-0 top-[280px] h-5 bg-linear-to-b from-panel/0 to-panel" />
          </>
        }
      >
        {/* Clear of the slant, which is at its widest down here. */}
        <div className="absolute right-11 bottom-4 left-4.5">
          <h2 className="font-display text-lg leading-tight text-white">
            {specialist.name}
          </h2>
          <HpChange value={specialist.hp} className="mt-1" />
        </div>
      </ArtPane>

      <div className="flex min-w-0 flex-col gap-2.5 px-6 pt-6 [grid-area:about] sm:pl-7 lg:pr-0">
        <p className="max-w-[56ch] text-xl leading-tight">
          {specialist.description}
        </p>
        <SpecialistGifts
          gifts={specialist.gives}
          className="mt-1 border-t border-edge/60 pt-3.5"
        />
        <div className="mt-1 flex flex-col gap-2.5 border-t border-edge/60 pt-3.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-text-dim">Starting lineup</p>
            <HpChange value={lineup.hp} />
          </div>
          <ul className="flex gap-3">
            {lineup.squads.map((squad) => (
              <li key={squad.unit.slug}>
                <SquadPicture {...squad} size="large" linked />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* The number and what stands against it sit side by side where there is room for both. */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-7 gap-y-2.5 px-6 pt-5 [grid-area:total] lg:pt-6 lg:pl-7">
        <HpTotal label="Initial HP" value={total} />
        <div className="flex max-w-105 min-w-0 flex-[1_1_20rem] flex-col gap-2.5">
          {children}
        </div>
      </div>

      {/* A sign stays with the number after it where the sum wraps. */}
      <div
        role="group"
        aria-label="How your Initial HP adds up"
        className="mx-6 mt-5 flex flex-wrap items-end gap-x-4.5 gap-y-3 border-t border-edge/60 pt-4 pb-6 [grid-area:sum] lg:ml-7"
      >
        <Term label={`Base HP in ${mode}`}>
          <RunningNumber value={base} />
        </Term>
        {/* Keyed by its place in the sum and not by the pick, so that its number runs to the next pick's. */}
        {[specialist, lineup].map(({ name, hp }, place) => (
          <span key={place} className="flex items-end gap-4.5">
            <span className={SIGN}>{hp < 0 ? "−" : "+"}</span>
            <Term label={name} tone={hpTone(hp)}>
              <RunningNumber value={Math.abs(hp)} />
            </Term>
          </span>
        ))}
        <span className="flex items-end gap-4.5">
          <span className={SIGN}>=</span>
          <span className="flex flex-col">
            <span className="text-base leading-tight whitespace-nowrap text-sky">
              Initial HP
            </span>
            <span className="font-display text-2xl/9 font-bold text-white">
              <RunningNumber value={total} />
            </span>
          </span>
        </span>
      </div>
    </section>
  );
}

/**
 * The panel with no opening in it yet: its frame and the empty pane of the
 * art. The page is prerendered with it, and it stands until the browser has
 * drawn an opening. It is as tall as the panel of a specialist that hands
 * nothing out, which most are, so that little below it moves when it fills.
 */
export function UndealtPanel() {
  return (
    <div
      aria-busy="true"
      className={`${frameStyles()} mt-5 min-h-256 sm:min-h-[631px] lg:min-h-[389px] ${PLACES}`}
    >
      <Backdrop />
      <ArtPane />
    </div>
  );
}
