import type { ReactNode } from "react";
import { readDescription, type Piece } from "@/lib/strategies/description";

/**
 * How a description looks, on its page and in the editor alike, so what its
 * author sees while writing is what everyone gets. The size and the color of
 * the text are up to whatever it stands in.
 */
export const DESCRIPTION_LOOK =
  "leading-relaxed wrap-anywhere [&>*+*]:mt-3 [&_h3]:font-display [&_h3]:text-[1.15em] [&_h3]:leading-snug [&_h3]:text-white [&>*+h3]:mt-6 [&_li+li]:mt-1 [&_li::marker]:text-sky [&_li>:is(ul,ol)]:mt-1 [&_ol]:list-decimal [&_ol]:pl-7 [&_strong]:font-semibold [&_strong]:text-white [&_ul]:list-disc [&_ul]:pl-7";

/** A piece as a page has it. Its words are text, whatever is typed in them. */
function draw({ type, text, marks = [], attrs, content = [] }: Piece) {
  const inside = content.map((piece, index) => (
    <Drawn key={index} piece={piece} />
  ));

  switch (type) {
    case "text":
      return marks.reduce<ReactNode>(
        (words, mark) =>
          mark.type === "bold" ? <strong>{words}</strong> : <em>{words}</em>,
        text,
      );
    case "hardBreak":
      return <br />;
    case "heading":
      return <h3>{inside}</h3>;
    case "bulletList":
      return <ul>{inside}</ul>;
    case "orderedList":
      return <ol start={Number(attrs?.start ?? 1)}>{inside}</ol>;
    case "listItem":
      return <li>{inside}</li>;
    case "paragraph":
      // An empty line is as high as one with words on it.
      return <p>{inside.length > 0 ? inside : <br />}</p>;
    default:
      return inside;
  }
}

function Drawn({ piece }: { piece: Piece }) {
  return <>{draw(piece)}</>;
}

/** A strategy's description as its author laid it out. */
export function Description({ text }: { text: string }) {
  return (
    <div
      className={`${DESCRIPTION_LOOK} max-w-3xl text-xl whitespace-pre-line text-text`}
    >
      <Drawn piece={readDescription(text)} />
    </div>
  );
}
