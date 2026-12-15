"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteStrategy } from "@/app/strategies/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FAILED } from "@/lib/accounts/auth-client";
import { track } from "@/lib/site/analytics";

type DeleteStrategyProps = {
  id: string;
  /** The board the strategy is laid out on, for the count of what is deleted. */
  boardId: string;
  open: boolean;
  onClose: () => void;
  /**
   * Set where the page that asked is still worth going back to once the
   * strategy is gone, as the planner's board is. The strategy's own page is
   * not, and the list takes its place in the way back.
   */
  keepsWayBack?: boolean;
  /** Told once the strategy is gone, before the list takes over. */
  onDeleted?: () => void;
};

/**
 * Asks before a strategy is deleted for good, deletes it, and leaves for the
 * list of strategies. Only its author gets to ask.
 */
export function DeleteStrategy({
  id,
  boardId,
  open,
  onClose,
  keepsWayBack = false,
  onDeleted,
}: DeleteStrategyProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  async function remove() {
    if (busy) return;

    setProblem(undefined);
    setBusy(true);
    try {
      const refused = await deleteStrategy(id);
      if (!refused) {
        track("strategy_deleted", { board_id: boardId });
        onDeleted?.();
        // The dialog stays as it is until the list takes over.
        if (keepsWayBack) router.push("/strategies");
        else router.replace("/strategies");
        return;
      }
      setProblem(refused.error);
    } catch {
      setProblem(FAILED);
    }
    setBusy(false);
  }

  function close() {
    if (busy) return;

    setProblem(undefined);
    onClose();
  }

  return (
    <Dialog
      title="Delete This Strategy?"
      open={open}
      onClose={close}
      tone="danger"
    >
      <p className="mt-2 text-lg">
        It goes for good, with its votes. Copies that other players saved from
        it stay.
      </p>
      <p role="alert" className="mt-4 text-base text-red-300 empty:hidden">
        {problem}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button kind="secondary" onClick={close}>
          Cancel
        </Button>
        <Button kind="danger" disabled={busy} onClick={remove}>
          Delete Forever
        </Button>
      </div>
    </Dialog>
  );
}
