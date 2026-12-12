import type { NextRequest } from "next/server";
import { thumbAddress } from "@/lib/board-preview";
import { patch } from "@/lib/patch";
import { db } from "@/lib/server/db";
import { KEPT, NOT_KEPT } from "@/lib/server/kept";
import { failed } from "@/lib/server/log";
import { listStrategies } from "@/lib/server/strategies";
import { strategyPartsOf } from "@/lib/strategy-data";
import type { ListAnswer } from "@/lib/strategy-list";
import { rowPartsOf } from "@/lib/strategy-parts";
import { readListQuery } from "@/lib/strategy-rules";

/** A board that cannot be read shows nothing of itself in its row. */
const NO_PARTS = { units: [], specialists: [] };

/**
 * A stretch of the list of strategies: `?board=`, `?updates=` and `?sort=`
 * as the list's own address has them, `?after=` to go on from where the
 * stretch before ended, and `?author=` for one player's. The list asks here
 * from the browser, so that its page can be kept as it is while strategies
 * are published and voted on. What each row draws of its board is read from
 * the board's code here, and the browser is spared the game's data.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  try {
    const { items, next } = await listStrategies(db, readListQuery(params), {
      current: patch.name,
      author: params.get("author") ?? undefined,
    });
    const answer: ListAnswer = {
      items: items.map(({ code, ...item }) => {
        const parts = strategyPartsOf(code);

        return {
          ...item,
          ...(parts ? rowPartsOf(parts) : NO_PARTS),
          thumb: thumbAddress(code),
        };
      }),
      next,
    };

    return Response.json(answer, { headers: { "Cache-Control": KEPT } });
  } catch (error) {
    failed("Listing strategies", error);
    return Response.json(
      { error: "Something went wrong. Try again in a moment." },
      { status: 500, headers: { "Cache-Control": NOT_KEPT } },
    );
  }
}
