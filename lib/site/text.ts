/*
 * What visitors type, as it is kept: the titles and descriptions of
 * strategies, and the messages of the contact box and the answers to them.
 */

/**
 * How long a text is, as the database counts it: by character, where an
 * emoji is one and not the two that a string's own length makes of it.
 */
export function lengthOf(text: string): number {
  return Array.from(text).length;
}

/** Text as HTML holds it, between tags or in an attribute. */
export function escaped(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Said of a text that is longer than it may be. */
export function upTo(max: number): string {
  return `Up to ${max.toLocaleString("en-US")} characters.`;
}

/**
 * Marks that turn the text around them to run the other way. Left in, one
 * could reach past the words it came with on a page.
 */
const TURNS = /[‪-‮⁦-⁩]/g;

/**
 * Text of one line: every run of blanks and of what is no text is one space.
 */
export function cleanLine(text: string): string {
  return text
    .replace(TURNS, "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim();
}

/**
 * Text of several lines keeps its line breaks, however they were sent, and
 * its tabs. Whatever else is no text is taken out: the database refuses some
 * of it.
 */
export function onlyText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(TURNS, "")
    .replace(/[^\P{Cc}\n\t]/gu, "");
}

/** The same with no blanks at its ends. */
export function cleanText(text: string): string {
  return onlyText(text).trim();
}
