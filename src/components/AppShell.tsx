"use client";

import { MemberStrip } from "@/components/MemberStrip";
import { OfflineToast } from "@/components/OfflineToast";
import { AssignedScreen } from "@/components/PhaseScreens/AssignedScreen";
import { LobbyScreen } from "@/components/PhaseScreens/LobbyScreen";
import { RoomHeader } from "@/components/RoomHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useJoinedRoom } from "@/store/roomStore";

export function AppShell() {
  const room = useJoinedRoom();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-4 px-3 py-3 sm:px-6 sm:py-5">
      {room === null ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <RoomHeader code={room.code} phase={room.roomState.phase} />
          <MemberStrip
            players={room.players}
            selfUid={room.uid}
            dealtUids={room.roomState.dealtUids}
          />
          <main>
            {room.roomState.phase === "assigned" ? (
              <AssignedScreen room={room} />
            ) : (
              <LobbyScreen room={room} />
            )}
          </main>
        </>
      )}
      <OfflineToast />
    </div>
  );
}
