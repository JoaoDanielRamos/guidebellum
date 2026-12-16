import type { NextRequest } from "next/server";
import { thumbAddress } from "@/lib/board/preview";
import { gameUpdate } from "@/lib/game/game-update";
import { db } from "@/lib/server/db";
import { failed } from "@/lib/server/log";
import { listStrategies } from "@/lib/server/strategies";
import { getPlayer } from "@/lib/server/users";
import { KEPT, NOT_KEPT } from "@/lib/site/kept";
import { FAILED } from "@/lib/site/refused";
import type { ListAnswer } from "@/lib/strategies/list";
import { rowPartsOf } from "@/lib/strategies/parts";
import { strategyPartsOf } from "@/lib/strategies/parts-from-code";
import { readListQuery } from "@/lib/strategies/rules";

/** A board that cannot be read shows nothing of itself in its row. */
const NO_PARTS = { units: [], specialists: [] };

/**
 * A stretch of the list of strategies: `?board=`, `?updates=` and `?sort=`
 * as the list's own address has them, `?after=` to go on from where the
 * stretch before ended, and `?author=` for one player's, which also says who
 * the player is, or answers 404 where nobody has that name. The list asks
 * here from the browser, so that its page can be kept as it is while
 * strategies are published and voted on. What each row draws of its board is
 * read from the board's code here, and the browser is spared the game's data.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const author = params.get("author") ?? undefined;

  try {
    const player =
      author === undefined ? undefined : await getPlayer(db, author);
    if (player === null) {
      // Kept as any other answer is: the same name asked again costs nothing.
      return Response.json(
        { error: "No player by that name." },
        { status: 404, headers: { "Cache-Control": KEPT } },
      );
    }

    const { items, next } = await listStrategies(db, readListQuery(params), {
      current: gameUpdate.name,
      author,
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
      player,
    };

    return Response.json(answer, { headers: { "Cache-Control": KEPT } });
  } catch (error) {
    failed("Listing strategies", error);
    return Response.json(
      { error: FAILED },
      { status: 500, headers: { "Cache-Control": NOT_KEPT } },
    );
  }
}
