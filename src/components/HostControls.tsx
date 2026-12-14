"use client";

import {
  DoorClosed,
  Flag,
  RotateCcw,
  SkipForward,
  TimerReset,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { RemovePlayerDialog } from "@/components/RemovePlayerDialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorText } from "@/components/ui/ErrorText";
import { hostControlsFor } from "@/game/hostControls";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

type ControlProps = Readonly<{
  Icon: LucideIcon;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}>;

function Control({ Icon, label, disabled, onClick }: ControlProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-black/30 px-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </button>
  );
}

type OpenDialog = "remove" | "end" | "close" | null;

export function HostControls({ room }: Readonly<{ room: JoinedRoom }>) {
  const { skipPhase, addTime, endGame, newGame, closeRoom } = useRoomStore(
    useShallow((store) => ({
      skipPhase: store.skipPhase,
      addTime: store.addTime,
      endGame: store.endGame,
      newGame: store.newGame,
      closeRoom: store.closeRoom,
    })),
  );
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const task = useAsyncTask();
  const { canSkip, canExtend, canEnd, canRestart } = hostControlsFor(
    room.meta.mode,
    room.roomState.phase,
  );
  const close = () => setDialog(null);

  return (
    <section aria-label="Host controls" className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-2">
        {canSkip && (
          <Control
            Icon={SkipForward}
            label="Skip"
            disabled={task.isPending}
            onClick={() => task.run(skipPhase)}
          />
        )}
        {canExtend && (
          <Control
            Icon={TimerReset}
            label="+30s"
            disabled={task.isPending}
            onClick={() => task.run(addTime)}
          />
        )}
        {canRestart && (
          <Control
            Icon={RotateCcw}
            label="New game"
            disabled={task.isPending}
            onClick={() => task.run(newGame)}
          />
        )}
        {room.players.some((player) => !player.isHost) && (
          <Control Icon={UserX} label="Remove player" onClick={() => setDialog("remove")} />
        )}
        {canEnd && <Control Icon={Flag} label="End game" onClick={() => setDialog("end")} />}
        <Control Icon={DoorClosed} label="Close room" onClick={() => setDialog("close")} />
      </div>
      {canSkip && (
        <p className="text-xs text-muted">Keep this tab open: the game runs on your device.</p>
      )}
      <ErrorText message={task.error ?? room.engineProblem} />

      {dialog === "remove" && <RemovePlayerDialog room={room} onClose={close} />}
      {dialog === "end" && (
        <ConfirmDialog
          title="End the game?"
          message="Nobody wins, and everyone's role is revealed."
          confirmLabel="End game"
          onConfirm={endGame}
          onClose={close}
        />
      )}
      {dialog === "close" && (
        <ConfirmDialog
          title="Close the room?"
          message="Everyone is removed and the room is deleted."
          confirmLabel="Close it"
          onConfirm={closeRoom}
          onClose={close}
        />
      )}
    </section>
  );
}
