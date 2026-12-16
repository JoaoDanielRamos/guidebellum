// The paths here are written out in full, with no `@/`, so the tests can load
// this file with nothing but Node.
import {
  EMPTY_YOUR_PLAN,
  isAsStarted,
  SIDES,
  STARTING,
  type Army,
  type Built,
  type Layout,
  type Squad,
  type YourPlan,
} from "./layout.ts";

/**
 * The names a code stands for. A code holds a name's place in its list, not
 * the name, so a list only ever grows at its end: a name that moved would
 * turn every link already shared into another board.
 */
export type CodeTables = {
  boards: { id: string; seats: string[] }[];
  units: string[];
  items: string[];
  techs: string[];
  /** The reinforcements, then the tower upgrades. */
  upgrades: string[];
  buildings: string[];
  /** What Your Plan names, with its reinforcements among the upgrades. */
  specialists: string[];
  lineups: string[];
};

/**
 * The longest code that is read. It is several times what a full board takes.
 * The database checks it too, so a change here needs a migration: run
 * `npm run db:generate`.
 */
export const MAX_CODE = 2048;

/**
 * The first character of a code: which way of writing the rest it is. The
 * second way is the first with Your Plan after it. A board with nothing in it is still
 * written the first way, so it keeps the code it always had.
 */
const PLAIN = "1";
const WITH_YOUR_PLAN = "2";

/** Each stands for six bits. All of them can be in an address as they are. */
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** How many bits each part of a code takes. */
const BITS = {
  board: 3,
  seat: 2,
  buildings: 8,
  /** How many purchases a side has, and how many kits. */
  bought: 6,
  /** A tech, a reinforcement or a tower upgrade. */
  name: 9,
  times: 4,
  unit: 6,
  /** How many techs a kit has, and how many reinforcements. */
  kit: 4,
  squads: 10,
  /** A column or a row. */
  square: 7,
  level: 4,
  item: 6,
  /** How many specialists Your Plan has. */
  specialists: 2,
  specialist: 5,
  /** How many lineups Your Plan has, and how many reinforcements. */
  listed: 6,
  lineup: 6,
};

/** The most that fits in a part of that many bits. */
const most = (bits: number) => 2 ** bits - 1;

/**
 * What a code has room for: how many names each list can hold before there
 * is no number for the next, and the most a level, a board's side or a count
 * can be. See `lib/board/guard.ts`.
 */
export const ROOM = {
  boards: 2 ** BITS.board,
  seats: 2 ** BITS.seat,
  units: 2 ** BITS.unit,
  items: 2 ** BITS.item,
  techs: 2 ** BITS.name,
  upgrades: 2 ** BITS.name,
  buildings: BITS.buildings,
  level: most(BITS.level),
  /** The squares a board is across, or down. */
  squares: 2 ** BITS.square,
  /** The techs of one unit, and its reinforcements. */
  kit: most(BITS.kit),
  /** One purchase, made again and again. */
  times: most(BITS.times) + 1,
  /** The kits one side has, and its purchases. */
  bought: most(BITS.bought),
  specialists: 2 ** BITS.specialist,
  lineups: 2 ** BITS.lineup,
  /** The specialists Your Plan has. */
  planned: most(BITS.specialists),
  /** The lineups Your Plan has, and its reinforcements. */
  listed: most(BITS.listed),
};

type Writer = {
  put: (value: number, bits: number) => void;
  text: () => string;
};

function writer(): Writer {
  const sixes: number[] = [];
  let held = 0;
  let free = 6;

  return {
    put(value, bits) {
      for (let bit = bits - 1; bit >= 0; bit--) {
        held = (held << 1) | ((value >> bit) & 1);
        free -= 1;

        if (free === 0) {
          sixes.push(held);
          held = 0;
          free = 6;
        }
      }
    },
    text() {
      const all = free < 6 ? [...sixes, held << free] : sixes;
      return all.map((six) => ALPHABET[six]).join("");
    },
  };
}

type Reader = {
  take: (bits: number) => number;
  /** Set once more was asked for than the text holds. */
  short: boolean;
};

/** Nothing for text with a character that stands for no bits. */
function reader(text: string): Reader | undefined {
  const sixes = [...text].map((character) => ALPHABET.indexOf(character));
  if (sixes.includes(-1)) return undefined;

  let at = 0;

  return {
    short: false,
    take(bits) {
      let value = 0;

      for (let count = 0; count < bits; count++, at++) {
        const six = sixes[Math.floor(at / 6)];
        if (six === undefined) this.short = true;

        value = (value << 1) | (((six ?? 0) >> (5 - (at % 6))) & 1);
      }

      return value;
    },
  };
}

/** A name's place in its list, for each name the list has. */
function placesOf(names: string[], list: string[], atMost: number): number[] {
  return names
    .map((name) => list.indexOf(name))
    .filter((place) => place >= 0)
    .slice(0, atMost);
}

/**
 * The places of the names in Your Plan, each once and the lowest first, so it
 * has one code however it was put together.
 */
function inOrder(names: string[], list: string[], atMost: number): number[] {
  return [...new Set(placesOf(names, list, Infinity))]
    .sort((a, b) => a - b)
    .slice(0, atMost);
}

function putSide(
  bits: Writer,
  built: Built,
  { purchases, kits }: Army,
  tables: CodeTables,
) {
  const { ids, reversed } = built;
  const taken = Object.entries(purchases)
    .map(([id, times]) => ({ place: tables.upgrades.indexOf(id), times }))
    .filter(({ place, times }) => place >= 0 && times >= 1)
    .slice(0, most(BITS.bought));
  const kitted = Object.entries(kits)
    .map(([unit, { techs, reinforcements }]) => ({
      unit: tables.units.indexOf(unit),
      techs: placesOf(techs, tables.techs, most(BITS.kit)),
      reinforcements: placesOf(reinforcements, tables.upgrades, most(BITS.kit)),
    }))
    .filter(
      ({ unit, techs, reinforcements }) =>
        unit >= 0 && techs.length + reinforcements.length > 0,
    )
    .slice(0, most(BITS.bought));

  // Most sides have the buildings a board starts with and nothing bought, and
  // one bit says so.
  const beyond = !isAsStarted(built) || taken.length > 0 || kitted.length > 0;
  bits.put(beyond ? 1 : 0, 1);
  if (!beyond) return;

  tables.buildings.forEach((id) => bits.put(ids.includes(id) ? 1 : 0, 1));
  bits.put(0, BITS.buildings - tables.buildings.length);
  bits.put(reversed ? 1 : 0, 1);

  bits.put(taken.length, BITS.bought);
  for (const { place, times } of taken) {
    bits.put(place, BITS.name);
    bits.put(Math.min(times, most(BITS.times) + 1) - 1, BITS.times);
  }

  bits.put(kitted.length, BITS.bought);
  for (const { unit, techs, reinforcements } of kitted) {
    bits.put(unit, BITS.unit);
    bits.put(techs.length, BITS.kit);
    for (const tech of techs) bits.put(tech, BITS.name);
    bits.put(reinforcements.length, BITS.kit);
    for (const reinforcement of reinforcements)
      bits.put(reinforcement, BITS.name);
  }
}

function takeSide(
  bits: Reader,
  tables: CodeTables,
): { built: Built; army: Army } {
  const army: Army = { purchases: {}, kits: {} };
  if (bits.take(1) === 0) {
    return { built: { ids: [...STARTING], reversed: false }, army };
  }

  const standing = Array.from(
    { length: BITS.buildings },
    () => bits.take(1) === 1,
  );
  const built = {
    ids: tables.buildings.filter((_, place) => standing[place]),
    reversed: bits.take(1) === 1,
  };

  for (let left = bits.take(BITS.bought); left > 0 && !bits.short; left--) {
    const id = tables.upgrades[bits.take(BITS.name)];
    const times = bits.take(BITS.times) + 1;
    if (id) army.purchases[id] = times;
  }

  for (let left = bits.take(BITS.bought); left > 0 && !bits.short; left--) {
    const unit = tables.units[bits.take(BITS.unit)];
    const named = (list: string[]) =>
      Array.from(
        { length: bits.take(BITS.kit) },
        () => list[bits.take(BITS.name)],
      ).filter((name) => name !== undefined);
    const techs = named(tables.techs);
    const reinforcements = named(tables.upgrades);

    if (unit && techs.length + reinforcements.length > 0)
      army.kits[unit] = { techs, reinforcements };
  }

  return { built, army };
}

type Places = {
  specialists: number[];
  lineups: number[];
  reinforcements: number[];
};

function putYourPlan(
  bits: Writer,
  { specialists, lineups, reinforcements }: Places,
) {
  bits.put(specialists.length, BITS.specialists);
  for (const place of specialists) bits.put(place, BITS.specialist);
  bits.put(lineups.length, BITS.listed);
  for (const place of lineups) bits.put(place, BITS.lineup);
  bits.put(reinforcements.length, BITS.listed);
  for (const place of reinforcements) bits.put(place, BITS.name);
}

function takeYourPlan(bits: Reader, tables: CodeTables): YourPlan {
  // A place said twice counts once, and what comes back is in the list's order.
  const named = (list: string[], count: number, each: number) => {
    const places = new Set<number>();

    for (let left = bits.take(count); left > 0 && !bits.short; left--) {
      places.add(bits.take(each));
    }

    return list.filter((_, place) => places.has(place));
  };

  return {
    specialists: named(tables.specialists, BITS.specialists, BITS.specialist),
    lineups: named(tables.lineups, BITS.listed, BITS.lineup),
    reinforcements: named(tables.upgrades, BITS.listed, BITS.name),
  };
}

/**
 * A layout as a short code for the page's address: the same things its text
 * says, as numbers packed six bits to a character. A squad with no level and
 * no item is four characters where its text is fifteen or so.
 *
 * What the text leaves out is left out here, and so is anything the lists do
 * not name. A layout on a board they do not name has no code at all.
 *
 * Your Plan follows the rest, and only a board with something in it is written
 * with it.
 */
export function packLayout(layout: Layout, tables: CodeTables): string {
  const board = tables.boards.findIndex(({ id }) => id === layout.board);
  const seat = tables.boards[board]?.seats.indexOf(layout.seat) ?? -1;
  if (board < 0 || seat < 0) return "";

  const bits = writer();
  bits.put(board, BITS.board);
  bits.put(seat, BITS.seat);

  for (const side of SIDES) {
    putSide(bits, layout.built[side], layout.armies[side], tables);
  }

  const onSquare = (at: number) =>
    Number.isInteger(at) && at >= 0 && at <= most(BITS.square);
  const squads = layout.squads
    .map((squad) => ({ ...squad, unit: tables.units.indexOf(squad.unit) }))
    .filter(
      ({ unit, column, row }) => unit >= 0 && onSquare(column) && onSquare(row),
    )
    .slice(0, most(BITS.squads));

  bits.put(squads.length, BITS.squads);
  for (const { unit, column, row, turned, level = 1, item } of squads) {
    const carried = item ? tables.items.indexOf(item) : -1;

    bits.put(unit, BITS.unit);
    bits.put(column, BITS.square);
    bits.put(row, BITS.square);
    bits.put(turned ? 1 : 0, 1);
    bits.put(level > 1 ? 1 : 0, 1);
    if (level > 1) bits.put(Math.min(level, most(BITS.level)), BITS.level);
    bits.put(carried >= 0 ? 1 : 0, 1);
    if (carried >= 0) bits.put(carried, BITS.item);
  }

  const { yourPlan } = layout;
  const places: Places = {
    specialists: inOrder(
      yourPlan.specialists,
      tables.specialists,
      most(BITS.specialists),
    ),
    lineups: inOrder(yourPlan.lineups, tables.lineups, most(BITS.listed)),
    reinforcements: inOrder(
      yourPlan.reinforcements,
      tables.upgrades,
      most(BITS.listed),
    ),
  };
  const listed =
    places.specialists.length +
      places.lineups.length +
      places.reinforcements.length >
    0;
  if (!listed) return PLAIN + bits.text();

  putYourPlan(bits, places);

  return WITH_YOUR_PLAN + bits.text();
}

/**
 * Reads a code back. Nothing comes back for text that is not a code: one of
 * another format, one with a character no code has, one cut short, one that
 * names a board the lists lack. A squad, anything bought or a part of Your Plan
 * whose number the lists have no name for is left out and the rest kept, as
 * when a link was made by a newer version of the site than the one reading it.
 */
export function unpackLayout(
  code: string,
  tables: CodeTables,
): Layout | undefined {
  const format = code[0];
  if (
    code.length > MAX_CODE ||
    (format !== PLAIN && format !== WITH_YOUR_PLAN)
  ) {
    return undefined;
  }

  const bits = reader(code.slice(1));
  if (!bits) return undefined;

  const board = tables.boards[bits.take(BITS.board)];
  const seat = board?.seats[bits.take(BITS.seat)];
  const yours = takeSide(bits, tables);
  const enemy = takeSide(bits, tables);

  const squads: Squad[] = [];
  for (let left = bits.take(BITS.squads); left > 0 && !bits.short; left--) {
    const unit = tables.units[bits.take(BITS.unit)];
    const column = bits.take(BITS.square);
    const row = bits.take(BITS.square);
    const turned = bits.take(1) === 1;
    const level = bits.take(1) === 1 ? bits.take(BITS.level) : 1;
    const item =
      bits.take(1) === 1 ? tables.items[bits.take(BITS.item)] : undefined;

    if (unit) {
      squads.push({
        unit,
        column,
        row,
        turned,
        ...(level > 1 ? { level } : {}),
        ...(item ? { item } : {}),
      });
    }
  }

  const yourPlan =
    format === WITH_YOUR_PLAN ? takeYourPlan(bits, tables) : EMPTY_YOUR_PLAN;

  if (bits.short || !board || !seat) return undefined;

  return {
    board: board.id,
    seat,
    squads,
    armies: { yours: yours.army, enemy: enemy.army },
    built: { yours: yours.built, enemy: enemy.built },
    yourPlan,
  };
}

/** The address of the board page: bare, or showing the layout with this code. */
export function boardAddress(code: string): string {
  return code ? `/board/${code}` : "/board";
}

/** The code in an address of the board page, if it has one. */
export function codeIn(pathname: string): string | undefined {
  return /^\/board\/([^/]+)\/?$/.exec(pathname)?.[1];
}
