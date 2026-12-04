import soundsData from "@/data/sounds.json";

/**
 * A sound the game's own buttons make. The game does not play a clip the same
 * way twice: each time it draws a volume and a pitch from these ranges.
 */
export type Sound = {
  id: "hover" | "click";
  file: string;
  /** The quietest and the loudest it plays, where 1 is the file as it is. */
  volume: [number, number];
  /** The slowest and the fastest it plays, where 1 is the file's own speed. */
  pitch: [number, number];
  /**
   * How many copies of it the game lets play at once. One more is not played.
   * This is what keeps a pointer swept across a row of buttons from rattling.
   */
  limit: number;
  /**
   * How long a copy plays in the game, in seconds at the file's own speed.
   * The file here is shorter: the silence the game's clip ends on is cut.
   */
  duration: number;
};

export const sounds = soundsData as Sound[];
