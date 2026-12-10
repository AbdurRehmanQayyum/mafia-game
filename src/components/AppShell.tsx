"use client";

import { MotionConfig } from "framer-motion";
import { DepartureNotice } from "@/components/DepartureNotice";
import { HostControls } from "@/components/HostControls";
import { HostPausedOverlay } from "@/components/HostPausedOverlay";
import { MemberStrip } from "@/components/MemberStrip";
import { OfflineToast } from "@/components/OfflineToast";
import { PhaseBackdrop } from "@/components/PhaseBackdrop";
import { AssignedScreen } from "@/components/PhaseScreens/AssignedScreen";
import { GameScreen } from "@/components/PhaseScreens/GameScreen";
import { LobbyScreen } from "@/components/PhaseScreens/LobbyScreen";
import { RoomHeader } from "@/components/RoomHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { activeStepFor, visibleDeadline } from "@/game/engine";
import { isGameInProgress } from "@/game/setup";
import { useJoinedRoom, type JoinedRoom } from "@/store/roomStore";

function Screen({ room }: Readonly<{ room: JoinedRoom }>) {
  const { phase } = room.roomState;
  if (isGameInProgress(room.meta.mode, phase) || phase === "ended") {
    return <GameScreen room={room} />;
  }
  if (phase === "assigned") return <AssignedScreen room={room} />;
  return <LobbyScreen room={room} />;
}

function Room({ room }: Readonly<{ room: JoinedRoom }>) {
  const self = room.players.find((player) => player.uid === room.uid);
  const step = activeStepFor(room.roomState, self, room.ownRole?.role);

  return (
    <>
      <PhaseBackdrop phase={room.roomState.phase} />
      <RoomHeader
        code={room.code}
        phase={room.roomState.phase}
        deadline={visibleDeadline(room.roomState, step)}
      />
      {room.isHost && (
        <>
          <HostControls room={room} />
          <DepartureNotice key={room.roomState.round} room={room} />
        </>
      )}
      <MemberStrip players={room.players} selfUid={room.uid} dealtUids={room.roomState.dealtUids} />
      <main>
        <Screen room={room} />
      </main>
      <HostPausedOverlay room={room} />
    </>
  );
}

export function AppShell() {
  const room = useJoinedRoom();

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-4 px-3 py-3 sm:px-6 sm:py-5">
        {room === null ? <Skeleton className="h-96" /> : <Room room={room} />}
        <OfflineToast />
      </div>
    </MotionConfig>
  );
}
