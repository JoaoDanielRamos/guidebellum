import type { NextRequest } from "next/server";
import { db } from "@/lib/server/db";
import { KEPT, NOT_KEPT } from "@/lib/server/kept";
import { failed } from "@/lib/server/log";
import { scoresOf } from "@/lib/server/strategies";
import { FAILED } from "@/lib/site/refused";
import { readIds } from "@/lib/strategies/rules";

/**
 * The scores of the strategies a page shows, by id: `?ids=` with commas
 * between them. A page asks here from the browser, so that the page itself
 * can be kept as it is while the votes go on. A strategy that is hidden or
 * not there is left out of the answer.
 */
export async function GET(request: NextRequest) {
  const ids = readIds(request.nextUrl.searchParams.get("ids"));

  if (!ids) {
    return Response.json(
      { error: "Which strategies? Name their ids in `ids`." },
      { status: 400, headers: { "Cache-Control": NOT_KEPT } },
    );
  }

  try {
    return Response.json(await scoresOf(db, ids), {
      headers: { "Cache-Control": KEPT },
    });
  } catch (error) {
    failed("Reading scores", error);
    return Response.json(
      { error: FAILED },
      { status: 500, headers: { "Cache-Control": NOT_KEPT } },
    );
  }
}
