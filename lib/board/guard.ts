import { packLayout, ROOM, unpackLayout, type CodeTables } from "./code.ts";
import { writeLayout } from "./layout-text.ts";

/**
 * What stops the build before a link could come to mean another board: the
 * lists a code is read with must name all the game has and keep every name
 * in its place, and the game must not have grown past what a code can say.
 * `lib/board/tables.ts` runs both checks on the game's data.
 */

/**
 * Codes written down when each format was made, each with the text of the
 * layout it stands for. They have to read the same for as long as there are
 * links: one that reads otherwise means a list was reordered or the format
 * changed, and every link shared so far now opens another board.
 *
 * When the game renames something one of these has, its text here changes
 * with the name. Its code does not.
 */
export const KNOWN: [code: string, text: string][] = [
  ["1AACAKQA", "1v1/solo/crawler.10.32"],
  [
    "1LoAIcAIUgOFxFAAgENABQ4AgiBxEABioVKccEuggAw4A",
    "2v2/right/marksman.33.41.3.laser-sights_fang.23.32t_crawler.12.28/advanced-targeting-system_marksman.range-enhancement.elite-marksman.extended-range-marksman_crawler.replicate/enhanced-range_fang.range-enhancement.assault-fang",
  ],
  [
    "1BwIAEAAAAESMZAQklA",
    "1v1/solo/stormcaller.12.50_arclight.18.37/defensive-wall_anti-armor-cannon_reversed/no-buildings",
  ],
  [
    "1RQAAEAAAAESMZAQklZA",
    "2v2-compact/left/stormcaller.12.50_arclight.18.37.9/anti-armor-cannon/no-buildings",
  ],
  // The second format: Your Plan alone, and Your Plan after squads and armies.
  [
    "2AABAcEAEEBjQ",
    "1v1/solo////giant-specialist.training-specialist_marksman-sledgehammer.fang-steel-ball_shield-airdrop.supply-enhancement",
  ],
  [
    "2LoAIcAIUgOFxFAAgENABQ4AgiBxEABioVKccEuggAw4IDggAggMaA",
    "2v2/right/marksman.33.41.3.laser-sights_fang.23.32t_crawler.12.28/advanced-targeting-system_marksman.range-enhancement.elite-marksman.extended-range-marksman_crawler.replicate/enhanced-range_fang.range-enhancement.assault-fang/giant-specialist.training-specialist_marksman-sledgehammer.fang-steel-ball_shield-airdrop.supply-enhancement",
  ],
];

/** A short mark for a run of names. Another run, or the same in another order, has another. */
function markOf(names: string[]): string {
  let hash = 0x811c9dc5;

  for (const character of names.join("\n")) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }

  return (hash >>> 0).toString(36);
}

/**
 * How many names each list has, and the mark of those names in their order.
 * The names have to stay as they are, each in its place. A name added at the
 * end is not held in place until its list is sealed again, so the build
 * stops there too, and its fault gives the count and mark to put here.
 */
export const SEALED: Record<string, [names: number, mark: string]> = {
  boards: [3, "57hxxg"],
  units: [33, "wukrw3"],
  items: [26, "19temug"],
  techs: [120, "tc6o88"],
  upgrades: [137, "1wi77v9"],
  buildings: [3, "cnczkg"],
  specialists: [16, "hxcmmo"],
  lineups: [29, "1veuqnm"],
};

/**
 * What is wrong with the lists, in words, or nothing: a name twice, more
 * names than a code has room for, something the game has that no list names,
 * a name that is not where it was, a name added and not yet sealed, or a
 * known code that no longer reads as its layout. `game` is the same lists as
 * the game's data would fill them today, in any order.
 */
export function faultIn(
  tables: CodeTables,
  game: CodeTables,
  known = KNOWN,
  sealed = SEALED,
): string | undefined {
  const lists: [
    list: string,
    names: string[],
    wanted: string[],
    room: number,
  ][] = [
    [
      "boards",
      tables.boards.map(({ id }) => id),
      game.boards.map(({ id }) => id),
      ROOM.boards,
    ],
    ...tables.boards.map(
      ({ id, seats }): [string, string[], string[], number] => [
        `the seats of ${id}`,
        seats,
        game.boards.find((board) => board.id === id)?.seats ?? [],
        ROOM.seats,
      ],
    ),
    ["units", tables.units, game.units, ROOM.units],
    ["items", tables.items, game.items, ROOM.items],
    ["techs", tables.techs, game.techs, ROOM.techs],
    ["upgrades", tables.upgrades, game.upgrades, ROOM.upgrades],
    ["buildings", tables.buildings, game.buildings, ROOM.buildings],
    ["specialists", tables.specialists, game.specialists, ROOM.specialists],
    ["lineups", tables.lineups, game.lineups, ROOM.lineups],
  ];

  for (const [list, names, wanted, room] of lists) {
    const twice = names.find((name, at) => names.indexOf(name) !== at);
    if (twice) {
      return `data/board-codes.json has "${twice}" twice in ${list}. A code could not tell the two apart.`;
    }

    if (names.length > room) {
      return `data/board-codes.json has ${names.length} names in ${list} and a code has room for ${room}. The next one needs a new format beside this one.`;
    }

    const lacking = wanted.find((name) => !names.includes(name));
    if (lacking) {
      const gone = names.filter((name) => !wanted.includes(name));
      const renamed =
        gone.length > 0
          ? ` If it is something the game renamed, put the new name in its place instead, so links made before still mean it: the list has ${gone.map((name) => `"${name}"`).join(", ")}, which the game no longer has.`
          : "";

      return `data/board-codes.json does not have "${lacking}" in ${list}. If it is new to the game, add it at the end of the list, never in the middle.${renamed}`;
    }
  }

  const named: Record<string, string[]> = {
    ...tables,
    boards: tables.boards.map(({ id, seats }) => `${id}:${seats.join(",")}`),
  };
  for (const [list, [count, mark]] of Object.entries(sealed)) {
    const names = named[list];
    const now = markOf(names.slice(0, count));

    if (now !== mark) {
      return `The first ${count} names of ${list} in data/board-codes.json are not the ones the site's links were made with: one was moved, removed or put in the middle, and links people have shared now open other boards. Put the list back as it was and add new names at its end. If the game only renamed something and its new name is in the old one's place, the list is right, and its mark in SEALED in lib/board/guard.ts becomes "${now}".`;
    }

    if (names.length > count) {
      return `data/board-codes.json has ${names.length} names in ${list} and SEALED in lib/board/guard.ts holds the first ${count} in place. Until the new ones are sealed too, they could change places and nothing would notice. If they were added at the end, set ${list} in SEALED to [${names.length}, "${markOf(names)}"].`;
    }
  }

  for (const [code, text] of known) {
    const read = unpackLayout(code, tables);
    const now = read ? writeLayout(read) : "nothing";

    if (now !== text || (read && packLayout(read, tables) !== code)) {
      return `The board code "${code}" no longer stands for "${text}": it reads as "${now}". The way a code is written changed, and links people have shared now open other boards. If the game only renamed something, change the text kept with the code in lib/board/guard.ts.`;
    }
  }

  return undefined;
}

/** The most of each the game has today, which a code must have room for. */
export type Sizes = {
  /** The highest level a squad can be. */
  level: number;
  /** How many squares the largest board is across, or down. */
  squares: number;
  /** The most techs one unit has, and the most reinforcements. */
  techs: number;
  reinforcements: number;
  /** The most times one army purchase can be taken. */
  times: number;
  /** How many units can have a kit, and how much an army can buy. */
  units: number;
  purchases: number;
  /** How many specialists there are, and how many starting lineups. */
  specialists: number;
  lineups: number;
  /**
   * The most specialists Your Plan can name, and the most of its other lists.
   */
  planned: number;
  listed: number;
};

/**
 * What is wrong when the game has more of something than a code can say, or
 * nothing. A level, a square and a count are each a number of so many bits,
 * and one too large would be written as another.
 */
export function outgrown(sizes: Sizes): string | undefined {
  const parts: [has: number, room: number, what: string][] = [
    [sizes.level, ROOM.level, `a squad of level ${sizes.level}`],
    [sizes.squares, ROOM.squares, `a board of ${sizes.squares} squares`],
    [sizes.techs, ROOM.kit, `a unit with ${sizes.techs} techs`],
    [
      sizes.reinforcements,
      ROOM.kit,
      `a unit with ${sizes.reinforcements} reinforcements`,
    ],
    [sizes.times, ROOM.times, `an army purchase taken ${sizes.times} times`],
    [sizes.units, ROOM.bought, `${sizes.units} units that can each have a kit`],
    [sizes.purchases, ROOM.bought, `${sizes.purchases} purchases for an army`],
    [sizes.specialists, ROOM.specialists, `${sizes.specialists} specialists`],
    [sizes.lineups, ROOM.lineups, `${sizes.lineups} starting lineups`],
    [sizes.planned, ROOM.planned, `${sizes.planned} specialists for Your Plan`],
    [
      sizes.listed,
      ROOM.listed,
      `${sizes.listed} lineups or reinforcements for Your Plan`,
    ],
  ];
  const over = parts.find(([has, room]) => has > room);

  return over
    ? `The game now has ${over[2]} and a board code has room for ${over[1]}. It needs a new format beside this one in lib/board/code.ts.`
    : undefined;
}
