"use client";

import { Eye, Skull } from "lucide-react";
import { AnnouncementFeed } from "@/components/AnnouncementFeed";
import { AnnouncementToast } from "@/components/AnnouncementToast";
import { CloseRoomButton } from "@/components/CloseRoomButton";
import { DaylightScreen } from "@/components/PhaseScreens/DaylightScreen";
import { NightActionScreen } from "@/components/PhaseScreens/NightActionScreen";
import { SleepScreen } from "@/components/PhaseScreens/SleepScreen";
import { RolePeek } from "@/components/RolePeek";
import { ErrorText } from "@/components/ui/ErrorText";
import { activeStepFor } from "@/game/engine";
import { nameOf } from "@/game/playerName";
import type { Player } from "@/game/types";
import type { JoinedRoom } from "@/store/roomStore";

function SeatNotice({ self }: Readonly<{ self: Player | undefined }>) {
  if (self === undefined || (self.alive && !self.spectator)) return null;
  const Icon = self.spectator ? Eye : Skull;

  return (
    <p
      role="status"
      className="flex items-center gap-3 rounded-xl border border-line bg-black/50 p-3 font-semibold"
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      {self.spectator
        ? "You're watching this game as a spectator."
        : "You were eliminated — spectator mode"}
    </p>
  );
}

function Stage({ room }: Readonly<{ room: JoinedRoom }>) {
  if (room.roomState.phase !== "night") return <DaylightScreen room={room} />;

  const self = room.players.find((player) => player.uid === room.uid);
  const step = activeStepFor(room.roomState, self, room.ownRole?.role);
  if (step === null || room.ownRole === null) return <SleepScreen />;

  return <NightActionScreen room={room} step={step} info={room.ownRole} />;
}

/** A running Full Game: the stage, with the announcement feed beside it. */
export function GameScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  const self = room.players.find((player) => player.uid === room.uid);
  const isDealtIn = room.roomState.dealtUids.includes(room.uid);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <SeatNotice self={self} />
        <Stage room={room} />
        {isDealtIn && room.ownRole !== null && (
          <RolePeek
            key={room.roomState.round}
            info={room.ownRole}
            teammateNames={room.ownRole.mafiaTeamUids.map((uid) => nameOf(room.players, uid))}
          />
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
        <AnnouncementFeed announcements={room.announcements} />
        {room.isHost && (
          <>
            <ErrorText message={room.engineProblem} />
            <CloseRoomButton />
          </>
        )}
      </aside>

      <AnnouncementToast announcements={room.announcements} />
    </div>
  );
}
