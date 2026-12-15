import { answerWithPicture } from "@/components/board/picture/answer";
import { sharePicture } from "@/components/board/picture/share-picture";
import { PICTURE } from "@/lib/board/picture-size";
import { LOOK, pictureAddress } from "@/lib/board/preview";

/**
 * The picture a link to a board shows where it is pasted: the board with its
 * squads, beside the site's name.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/board-picture/[look]/[code]">,
) {
  return answerWithPicture(request, await params, {
    look: LOOK,
    addressOf: pictureAddress,
    size: PICTURE,
    draw: sharePicture,
  });
}
