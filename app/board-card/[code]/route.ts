import { boardCardPage } from "@/lib/board/board-card";
import { boardAddress } from "@/lib/board/code";
import { INVITATION } from "@/lib/board/headline";
import { writeLayout } from "@/lib/board/layout-text";
import { pictureAddress, previewOf } from "@/lib/board/preview";
import { SHARED, SITE_URL } from "@/lib/site/site";

/**
 * What an app is sent when it fetches a board's link to preview it: the
 * board's name and where its picture is. Such a request for `/board/` and a
 * code is sent here by `next.config.ts`.
 *
 * An address that is not a board with squads on it goes on to the page,
 * and is previewed as the page.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/board-card/[code]">,
) {
  const { code } = await params;
  const preview = previewOf(code);
  if (!preview) return Response.redirect(new URL("/board", request.url), 307);

  const card = boardCardPage({
    title: `${preview.title} | ${SHARED.siteName}`,
    description: INVITATION,
    address: SITE_URL + boardAddress(code),
    page: `${SITE_URL}/board`,
    open: `/board#${writeLayout(preview.layout)}`,
    picture: SITE_URL + pictureAddress(code),
    alt: `A Mechabellum board on ${SHARED.siteName}. ${preview.words}.`,
    site: SHARED,
  });

  return new Response(card, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // It is made in a moment, so nothing needs to keep it, and nothing
      // that kept it could then hand it to a browser.
      "Cache-Control": "no-store",
    },
  });
}
