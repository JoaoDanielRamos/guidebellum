import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { fonts } from "@/components/board/picture/files";
import type { OpenLayout } from "@/lib/board/layout";
import { previewOf } from "@/lib/board/preview";

type BoardPicture = {
  /** The number of its look. See `LOOK`. */
  look: string;
  /** Where the picture of the board with a code is. */
  addressOf: (code: string) => string;
  size: { width: number; height: number };
  draw: (layout: OpenLayout) => Promise<ReactElement>;
};

/**
 * Answers for a picture of a board.
 *
 * Its address has the board's code and the number of the picture's look, so
 * whatever fetched a picture may keep it for a year: a look that changes is
 * given another number. An address that is not a board with squads on it gets
 * no picture and costs nothing to turn away.
 *
 * An address with the number of another look is one a chat kept from when the
 * link was pasted. It is sent on to the picture as it looks now, so a change
 * of look does not leave old messages with a broken picture.
 */
export async function answerWithPicture(
  request: Request,
  asked: { look: string; code: string },
  { look, addressOf, size, draw }: BoardPicture,
): Promise<Response> {
  const preview = previewOf(asked.code);
  if (!preview) return new Response("No such picture", { status: 404 });

  if (asked.look !== look) {
    return Response.redirect(new URL(addressOf(asked.code), request.url), 308);
  }

  // Drawn to the end before anything is sent: a drawing that failed halfway
  // would otherwise go out as half a picture, to be kept for a year.
  const picture = await new ImageResponse(await draw(preview.layout), {
    ...size,
    fonts: await fonts,
  }).arrayBuffer();

  return new Response(picture, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
