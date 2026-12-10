"use client";

import { Eye, Skull } from "lucide-react";
import { AnnouncementFeed } from "@/components/AnnouncementFeed";
import { AnnouncementToast } from "@/components/AnnouncementToast";
import { CloseRoomButton } from "@/components/CloseRoomButton";
import { LastWordsModal } from "@/components/LastWordsModal";
import { DaylightScreen } from "@/components/PhaseScreens/DaylightScreen";
import { DuskScreen } from "@/components/PhaseScreens/DuskScreen";
import { EndScreen } from "@/components/PhaseScreens/EndScreen";
import { NightActionScreen } from "@/components/PhaseScreens/NightActionScreen";
import { SleepScreen } from "@/components/PhaseScreens/SleepScreen";
import { RolePeek } from "@/components/RolePeek";
import { SidePanel } from "@/components/SidePanel";
import { ErrorText } from "@/components/ui/ErrorText";
import { VotePanel } from "@/components/VotePanel";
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

function NightStage({ room }: Readonly<{ room: JoinedRoom }>) {
  const self = room.players.find((player) => player.uid === room.uid);
  const step = activeStepFor(room.roomState, self, room.ownRole?.role);
  if (step === null || room.ownRole === null) return <SleepScreen />;

  return <NightActionScreen room={room} step={step} info={room.ownRole} />;
}

function Stage({ room }: Readonly<{ room: JoinedRoom }>) {
  switch (room.roomState.phase) {
    case "night":
      return <NightStage room={room} />;
    case "vote":
      return <VotePanel room={room} />;
    case "dusk":
      return <DuskScreen room={room} />;
    case "ended":
      return <EndScreen room={room} />;
    default:
      return <DaylightScreen room={room} />;
  }
}

/** A Full Game: the stage, with announcements and the table talk beside it. */
export function GameScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  const self = room.players.find((player) => player.uid === room.uid);
  const isDealtIn = room.roomState.dealtUids.includes(room.uid);
  const isOver = room.roomState.phase === "ended";

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        {!isOver && <SeatNotice self={self} />}
        <Stage room={room} />
        {!isOver && isDealtIn && room.ownRole !== null && (
          <RolePeek
            key={room.roomState.round}
            info={room.ownRole}
            teammateNames={room.ownRole.mafiaTeamUids.map((uid) => nameOf(room.players, uid))}
          />
        )}
      </div>

      {/* On a narrow screen the chat comes first, since it is what players reach for. */}
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
        <div className="order-2 lg:order-1">
          <AnnouncementFeed announcements={room.announcements} />
        </div>
        <div className="order-1 lg:order-2">
          <SidePanel room={room} />
        </div>
        {room.isHost && (
          <div className="order-3 flex flex-col gap-4">
            <ErrorText message={room.engineProblem} />
            {!isOver && <CloseRoomButton />}
          </div>
        )}
      </aside>

      <AnnouncementToast announcements={room.announcements} />
      <LastWordsModal room={room} />
    </div>
  );
}
