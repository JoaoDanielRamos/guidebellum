import { ImageResponse } from "next/og";
import { LOOK, previewOf } from "@/lib/board-preview";
import { fonts } from "./files";
import { drawn, HEIGHT, WIDTH } from "./picture";

/**
 * The picture a link to a board shows where it is pasted: the board with its
 * squads, beside the site's name.
 *
 * The address has the board's code and the number of the picture's look, so
 * whatever fetched a picture may keep it for a year: a look that changes is
 * given another number. See `LOOK`. An address that is not a board with
 * squads on it gets no picture and costs nothing to turn away.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/board-picture/[look]/[code]">,
) {
  const { look, code } = await params;
  const preview = look === LOOK ? previewOf(code) : undefined;
  if (!preview) return new Response("No such picture", { status: 404 });

  // Drawn to the end before anything is sent: a drawing that failed halfway
  // would otherwise go out as half a picture, to be kept for a year.
  const picture = await new ImageResponse(await drawn(preview), {
    width: WIDTH,
    height: HEIGHT,
    fonts: await fonts,
  }).arrayBuffer();

  return new Response(picture, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control":
        "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
