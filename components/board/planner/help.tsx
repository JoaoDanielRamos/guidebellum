import type { Seat } from "@/lib/board/types";

type HelpProps = {
  seat: Seat;
  /** How many metres one side of a grid square is. */
  metres: number;
};

/** How the planner is used and what it goes by, under the board. */
export function Help({ seat, metres }: HelpProps) {
  return (
    <div className="flex flex-col gap-3 text-base text-text-dim">
      <p>
        Your field and the enemy&apos;s, square for square, with the flanks. Set
        squads down on your side to practice spacing and work out a layout, and
        on the enemy&apos;s side to plan against theirs. Pick a squad to give it
        a level, tech and an item, and its ring shows how far it then reaches.
      </p>
      <ul className="flex flex-col gap-1">
        <li>
          One square is {metres} m, the same metres a range is given in. The
          ring is a unit&apos;s range, drawn from the middle of its squad. A
          unit that reaches further in the air than on the ground, or the other
          way, has a ring for each, and the dashed one is for aircraft.
        </li>
        <li>
          The pointer names the squad it rests on. Pick a squad to set its level
          and its item, and the tech and the cards of its unit, which every
          squad of that unit on its side then has. A plus opens all there is to
          add, and what changes how far a unit reaches has a mark on it. What a
          whole army has bought is under the unit list, for you and for the
          enemy. A unit you are placing has the same controls: a level and an
          item set there go to the next squad you set down and to that one only,
          and the tech and the cards are your army&apos;s. From the keyboard,
          Enter on a squad goes to its controls and Escape comes back.
        </li>
        <li>
          The board starts both players with a Defensive Wall. Under the unit
          list, take it down once it is sold, for you and for the enemy.
          {seat.sites.length > 1 &&
            " The game deals it on one side or the other, and the arrows swap it over."}{" "}
          No squad can stand on a wall, so a squad in the way of one comes off
          the board. Update 2.2 took the cannons out of the game, so a board
          from before it opens here without them.
        </li>
        <li>
          Drag over empty ground to pick every squad the box touches, or hold
          Shift, Ctrl or ⌘ and click squads to add them or let them go. Ctrl A
          or ⌘ A picks all your squads, or all the enemy&apos;s when an enemy
          squad is picked. Squads picked together move together, by dragging one
          of them or with the arrow keys, and Delete takes them all off. As in
          the game, if one of them cannot stand where they are going, none of
          them moves.
        </li>
        <li>
          A squad you are placing shows green on your ground and red on the
          enemy&apos;s, where it becomes an enemy squad and is counted apart.
          Yellow stripes mean it cannot stand there.
        </li>
        <li>
          Your {seat.flanks.length === 1 ? "flank is" : "flanks are"} beside the
          enemy&apos;s field, and the enemy&apos;s{" "}
          {seat.enemyFlanks.length === 1 ? "is" : "are"} beside yours. Nobody
          can deploy to a flank before round {seat.flanks[0].openRound}.
        </li>
        {seat.ally && (
          <li>
            Your teammate&apos;s field is on your {seat.ally.side}, past the
            bright edge.{" "}
            {seat.ally.gap === 0
              ? "It starts where yours ends."
              : `It starts ${seat.ally.gap} squares from yours.`}
          </li>
        )}
      </ul>
    </div>
  );
}
