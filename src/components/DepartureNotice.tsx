"use client";

import { useState } from "react";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorText } from "@/components/ui/ErrorText";
import { isGameInProgress } from "@/game/setup";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

/** Tells the host that someone has dropped out, and asks what to do about it. */
export function DepartureNotice({ room }: Readonly<{ room: JoinedRoom }>) {
  const removePlayer = useRoomStore((store) => store.removePlayer);
  const endGame = useRoomStore((store) => store.endGame);
  const [kept, setKept] = useState<readonly string[]>([]);
  const [isEnding, setIsEnding] = useState(false);
  const removing = useAsyncTask();

  const gone = room.players.find(
    (player) => room.departed[player.uid] !== undefined && !kept.includes(player.uid),
  );
  if (gone === undefined || !isGameInProgress(room.meta.mode, room.roomState.phase)) return null;

  return (
    <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-detective bg-[#1b1710] p-4">
      <p className="text-sm">
        <strong>{gone.name} has left the game.</strong> They count as eliminated, and their role
        stays hidden.
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        <Button onClick={() => setKept([...kept, gone.uid])}>Keep as eliminated</Button>
        <Button
          variant="secondary"
          disabled={removing.isPending}
          onClick={() => removing.run(() => removePlayer(gone.uid))}
        >
          Remove from room
        </Button>
        <Button variant="secondary" onClick={() => setIsEnding(true)}>
          End game
        </Button>
      </div>
      <ErrorText message={removing.error} />
      {isEnding && (
        <ConfirmDialog
          title="End the game?"
          message="Nobody wins, and everyone's role is revealed."
          confirmLabel="End game"
          onConfirm={endGame}
          onClose={() => setIsEnding(false)}
        />
      )}
    </div>
  );
}
