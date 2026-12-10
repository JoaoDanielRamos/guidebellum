import { ImageResponse } from "next/og";
import { fonts } from "@/app/board-picture/[look]/[code]/files";
import { thumbnail } from "@/app/board-picture/[look]/[code]/picture";
import {
  previewOf,
  THUMB,
  THUMB_LOOK,
  thumbAddress,
} from "@/lib/board-preview";

/**
 * The small picture of a board, which a strategy has in a list: the board
 * alone, drawn as the picture of a shared link draws it.
 *
 * It goes by the same rules as that picture. The address has the board's
 * code and the number of the look, so a picture may be kept for a year
 * wherever it was fetched. See `THUMB_LOOK`. An address that is not a board
 * with squads on it gets no picture, and one with the number of another look
 * is sent on to the picture as it looks now.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/board-thumb/[look]/[code]">,
) {
  const { look, code } = await params;
  const preview = previewOf(code);
  if (!preview) return new Response("No such picture", { status: 404 });

  if (look !== THUMB_LOOK) {
    return Response.redirect(new URL(thumbAddress(code), request.url), 308);
  }

  // Drawn to the end before anything is sent: a drawing that failed halfway
  // would otherwise go out as half a picture, to be kept for a year.
  const picture = await new ImageResponse(await thumbnail(preview), {
    ...THUMB,
    fonts: await fonts,
  }).arrayBuffer();

  return new Response(picture, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
