import { answerWithPicture } from "@/components/board/picture/answer";
import { thumbnail } from "@/components/board/picture/thumbnail";
import { THUMB } from "@/lib/board/picture-size";
import { THUMB_LOOK, thumbAddress } from "@/lib/board/preview";

/**
 * The small picture of a board, which a strategy has in a list: the board
 * alone, drawn as the picture of a shared link draws it.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/board-thumb/[look]/[code]">,
) {
  return answerWithPicture(request, await params, {
    look: THUMB_LOOK,
    addressOf: thumbAddress,
    size: THUMB,
    draw: thumbnail,
  });
}
