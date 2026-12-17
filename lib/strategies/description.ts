/**
 * What a strategy's description can hold: paragraphs, headings and lists, with
 * words in bold and italic. It is kept as the text of the document the editor
 * works on. One written before there was an editor is kept as it was typed,
 * and reads as paragraphs.
 *
 * Nothing here knows of the editor, so the server and the tests can read a
 * description without it.
 */

import { lengthOf, onlyText } from "../site/text.ts";

/** A piece of a description, named and shaped as the editor has it. */
export type Piece = {
  type: string;
  text?: string;
  marks?: { type: string }[];
  attrs?: Record<string, unknown>;
  content?: Piece[];
};

const MARKS = ["bold", "italic"];

const IN_A_LINE = ["text", "hardBreak"];
const BLOCKS = ["paragraph", "heading", "bulletList", "orderedList"];

/** What each piece can hold. A piece that is not named here is no part of one. */
const HOLDS: Record<string, string[]> = {
  doc: BLOCKS,
  paragraph: IN_A_LINE,
  heading: IN_A_LINE,
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: BLOCKS,
};

/** The one size of heading there is, under the page's own two. */
export const HEADING = 3;

/**
 * A piece with only what a description can hold, or nothing when it is none.
 * It is built anew, so whatever else was sent with it is left behind.
 */
function known(sent: unknown, allowed: string[]): Piece | undefined {
  const piece = (sent ?? {}) as Piece;
  const { type } = piece;
  if (!allowed.includes(type)) return undefined;

  if (type === "hardBreak") return { type };
  if (type === "text") {
    const text = typeof piece.text === "string" ? onlyText(piece.text) : "";
    const marks = MARKS.filter(
      (mark) =>
        Array.isArray(piece.marks) &&
        piece.marks.some((one) => one?.type === mark),
    ).map((mark) => ({ type: mark }));

    return text
      ? { type, ...(marks.length > 0 && { marks }), text }
      : undefined;
  }

  const content = (Array.isArray(piece.content) ? piece.content : []).flatMap(
    (inside) => known(inside, HOLDS[type]) ?? [],
  );
  // A list with nothing in it is no list. An empty line is one.
  if (content.length === 0 && !["paragraph", "heading"].includes(type)) {
    return undefined;
  }

  const start = piece.attrs?.start;
  return {
    type,
    ...(type === "heading" && { attrs: { level: HEADING } }),
    ...(type === "orderedList" &&
      typeof start === "number" &&
      Number.isInteger(start) &&
      start > 1 &&
      start < 1000 && { attrs: { start } }),
    ...(content.length > 0 && { content }),
  };
}

/** Text typed with no editor: a paragraph between empty lines, its lines kept. */
function typed(text: string): Piece {
  const paragraphs = text.split(/(?:\r?\n){2,}/).map((paragraph) => ({
    type: "paragraph",
    content: paragraph
      .split(/\r?\n/)
      .flatMap((line, index): Piece[] => [
        ...(index > 0 ? [{ type: "hardBreak" }] : []),
        ...(line ? [{ type: "text", text: line }] : []),
      ]),
  }));

  return { type: "doc", content: paragraphs };
}

/** The document a text holds, or nothing when it is a text like any other. */
function documentIn(text: string): Piece | undefined {
  if (!text.startsWith("{")) return undefined;

  try {
    const sent = JSON.parse(text);
    if (sent?.type !== "doc" || !Array.isArray(sent.content)) return undefined;

    return known(sent, ["doc"]) ?? { type: "doc", content: [] };
  } catch {
    return undefined;
  }
}

/** A description as a document, however it is kept. */
export function readDescription(kept: string): Piece {
  return documentIn(kept) ?? typed(kept);
}

/** The words of a piece alone, with a line for each of its lines. */
export function wordsOf({ type, text, content = [] }: Piece): string {
  if (type === "text") return text ?? "";
  if (type === "hardBreak") return "\n";

  const between = type === "paragraph" || type === "heading" ? "" : "\n";
  return content.map(wordsOf).join(between);
}

/**
 * Whether two descriptions read the same, however each is kept: the editor
 * writes some things the site does not keep, and an older one is plain text.
 */
export function sameDescription(one: string, other: string): boolean {
  const [first, second] = [one, other].map((kept) =>
    JSON.stringify(readDescription(cleanDescription(kept))),
  );
  return one === other || first === second;
}

/** How long a description is to whoever reads it: its words and its lines. */
export function descriptionLength(kept: string): number {
  return kept ? lengthOf(wordsOf(readDescription(kept))) : 0;
}

/**
 * A description as it is kept: what it can hold and nothing else, with no
 * empty lines at its ends. Nothing is left of one without a word in it.
 */
export function cleanDescription(sent: string): string {
  const document = documentIn(sent);
  if (!document) return onlyText(sent).trim();

  const content = document.content ?? [];
  const said = (piece: Piece) => wordsOf(piece).trim() !== "";
  const first = content.findIndex(said);
  if (first < 0) return "";

  return JSON.stringify({
    type: "doc",
    content: content.slice(first, content.findLastIndex(said) + 1),
  });
}
