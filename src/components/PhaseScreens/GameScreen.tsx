"use client";

import { motion } from "framer-motion";
import { Eye, Skull } from "lucide-react";
import { AnnouncementFeed } from "@/components/AnnouncementFeed";
import { AnnouncementToast } from "@/components/AnnouncementToast";
import { BottomTabs } from "@/components/BottomTabs";
import { useGameTabs } from "@/components/hooks/useGameTabs";
import { useWakeLock } from "@/components/hooks/useWakeLock";
import { LastWordsModal } from "@/components/LastWordsModal";
import { DaylightScreen } from "@/components/PhaseScreens/DaylightScreen";
import { DuskScreen } from "@/components/PhaseScreens/DuskScreen";
import { EndScreen } from "@/components/PhaseScreens/EndScreen";
import { NightActionScreen } from "@/components/PhaseScreens/NightActionScreen";
import { SleepScreen } from "@/components/PhaseScreens/SleepScreen";
import { RolePeek } from "@/components/RolePeek";
import { SidePanel } from "@/components/SidePanel";
import { VotePanel } from "@/components/VotePanel";
import { activeStepFor } from "@/game/engine";
import { mustStayAwake } from "@/game/participants";
import { nameOf } from "@/game/playerName";
import type { JoinedRoom } from "@/store/roomStore";

/** Says why this player can only watch, if that is the case. */
function SeatNotice({ room }: Readonly<{ room: JoinedRoom }>) {
  const self = room.players.find((player) => player.uid === room.uid);
  if (self === undefined || (self.alive && !self.spectator)) return null;

  const Icon = self.spectator ? Eye : Skull;
  let message = "You were eliminated — spectator mode";
  if (room.departed[room.uid] !== undefined) message = "You're out of this game — spectator mode";
  if (self.spectator) message = "You're watching this game as a spectator.";

  return (
    <p
      role="status"
      className="flex items-center gap-3 rounded-xl border border-line bg-black/50 p-3 font-semibold"
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      {message}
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
  const { phase } = room.roomState;
  const tabs = useGameTabs(room);
  const self = room.players.find((player) => player.uid === room.uid);
  const isOver = phase === "ended";
  const isOut = !isOver && self?.alive === false;
  const isDealtIn = room.roomState.dealtUids.includes(room.uid);
  useWakeLock(
    !isOver && self !== undefined && mustStayAwake(self, room.roomState.dealtUids),
  );
  /** On a phone, only the open tab is shown. */
  const onlyOn = (shown: boolean) => (shown ? "" : "max-md:hidden");

  return (
    <div className="grid items-start gap-4 max-md:pb-20 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
      <div className={`flex min-w-0 flex-col gap-4 ${onlyOn(tabs.active === "game")}`}>
        {!isOver && <SeatNotice room={room} />}
        <motion.div
          key={phase}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className={isOut ? "saturate-50" : ""}
        >
          <Stage room={room} />
        </motion.div>
        {!isOver && isDealtIn && room.ownRole !== null && (
          <RolePeek
            key={room.roomState.round}
            info={room.ownRole}
            teammateNames={room.ownRole.mafiaTeamUids.map((uid) => nameOf(room.players, uid))}
          />
        )}
      </div>

      {/* Stacked on a tablet, the chat comes first, since it is what players reach for. */}
      <aside
        className={`flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 ${onlyOn(tabs.active !== "game")}`}
      >
        <div className={`order-2 lg:order-1 ${onlyOn(tabs.active === "announcements")}`}>
          <AnnouncementFeed announcements={room.announcements} />
        </div>
        <div className={`order-1 lg:order-2 ${onlyOn(tabs.active === "chat")}`}>
          <SidePanel room={room} />
        </div>
      </aside>

      <BottomTabs active={tabs.active} unread={tabs.unread} onSelect={tabs.select} />
      <AnnouncementToast announcements={room.announcements} />
      <LastWordsModal room={room} />
    </div>
  );
}
