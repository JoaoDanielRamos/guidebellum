import type { Seat } from "@/lib/board/types";

type HelpProps = {
  seat: Seat;
  /** How many metres one side of a grid square is. */
  metres: number;
};

/** How the planner is used and what it goes by, under the board. */
export function Help({ seat, metres }: HelpProps) {
  return (
    <ul className="flex flex-col gap-1 text-base text-text-dim">
      <li>
        One square is {metres} m, the same metres a range is given in. The ring
        is a unit&apos;s range, drawn from the middle of its squad. A unit that
        reaches further in the air than on the ground, or the other way, has a
        ring for each, and the dashed one is for aircraft.
      </li>
      <li>
        The pointer names the squad it rests on. Pick a squad to set its level
        and its item, and the tech and the cards of its unit, which every squad
        of that unit on its side then has. A plus opens all there is to add, and
        what changes how far a unit reaches has a mark on it. What a whole army
        has bought is under the unit list, for you and for the enemy. A unit you
        are placing has the same controls: a level and an item set there go to
        the next squad you set down and to that one only, and the tech and the
        cards are your army&apos;s. From the keyboard, Enter on a squad goes to
        its controls and Escape comes back.
      </li>
      <li>
        The board starts both players with a Defensive Wall and a Rapid-Fire
        Cannon. A match can deal the Anti-Armor Cannon in its place, or the wall
        alone: under the unit list, set the ones your match has, for you and for
        the enemy, and take one down once it is sold.
        {seat.sites.length > 1 &&
          " The game deals them one way round or the other, and the arrows swap them over."}{" "}
        No squad can stand on a building, so a squad in the way of one comes off
        the board.
      </li>
      <li>
        Drag over empty ground to pick every squad the box touches, or hold
        Shift, Ctrl or ⌘ and click squads to add them or let them go. Ctrl A or
        ⌘ A picks all your squads, or all the enemy&apos;s when an enemy squad
        is picked. Squads picked together move together, by dragging one of them
        or with the arrow keys, and Delete takes them all off. As in the game,
        if one of them cannot stand where they are going, none of them moves.
      </li>
      <li>
        A squad you are placing shows green on your ground and red on the
        enemy&apos;s, where it becomes an enemy squad and is counted apart.
        Yellow stripes mean it cannot stand there.
      </li>
      <li>
        Your {seat.flanks.length === 1 ? "flank is" : "flanks are"} beside the
        enemy&apos;s field, and the enemy&apos;s{" "}
        {seat.enemyFlanks.length === 1 ? "is" : "are"} beside yours. Nobody can
        deploy to a flank before round {seat.flanks[0].openRound}.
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
  );
}
