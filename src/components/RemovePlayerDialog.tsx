"use client";

import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { removalEffects } from "@/game/hostControls";
import type { Player } from "@/game/types";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

type RemovePlayerDialogProps = Readonly<{ room: JoinedRoom; onClose: () => void }>;

/** Pick a player, then confirm. */
export function RemovePlayerDialog({ room, onClose }: RemovePlayerDialogProps) {
  const removePlayer = useRoomStore((store) => store.removePlayer);
  // Held as it was when picked, so the dialog does not change as they disappear.
  const [chosen, setChosen] = useState<Player | null>(null);

  if (chosen !== null) {
    const { announce } = removalEffects(room.meta.mode, room.roomState, chosen, room.departed);
    return (
      <ConfirmDialog
        title={`Remove ${chosen.name}?`}
        message={
          announce
            ? "They're out of this game, and their role stays hidden."
            : "They'll be removed from the room."
        }
        confirmLabel="Remove"
        onConfirm={() => removePlayer(chosen.uid)}
        onClose={onClose}
      />
    );
  }

  return (
    <Modal title="Remove a player" onDismiss={onClose}>
      <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
        {room.players.filter((player) => !player.isHost).map((player) => (
          <li key={player.uid}>
            <button
              type="button"
              onClick={() => setChosen(player)}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-line bg-black/30 px-3 text-left font-medium hover:bg-white/10"
            >
              <Avatar name={player.name} seed={player.avatarSeed} />
              <span className="min-w-0 truncate">{player.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onClose}>
        Cancel
      </Button>
    </Modal>
  );
}
