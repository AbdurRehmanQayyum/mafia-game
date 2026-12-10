"use client";

import { CirclePause } from "lucide-react";
import { hostPauseAt } from "@/game/participants";
import { isGameInProgress } from "@/game/setup";
import { useSecondsLeft } from "@/store/clock";
import type { JoinedRoom } from "@/store/roomStore";

/** Covers the game while the host, whose device runs it, is away. Lifts when they return. */
export function HostPausedOverlay({ room }: Readonly<{ room: JoinedRoom }>) {
  const secondsUntilPause = useSecondsLeft(hostPauseAt(room.players));
  const isPaused =
    !room.isHost &&
    secondsUntilPause === 0 &&
    isGameInProgress(room.meta.mode, room.roomState.phase);
  if (!isPaused) return null;

  return (
    <div
      role="alert"
      className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center"
    >
      <CirclePause aria-hidden className="size-12 text-detective" />
      <p className="font-display text-xl font-bold">Host disconnected — game paused</p>
      <p className="text-sm text-muted">It picks up where it left off when they&apos;re back.</p>
    </div>
  );
}
