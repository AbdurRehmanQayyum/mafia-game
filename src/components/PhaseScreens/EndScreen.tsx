"use client";

import { motion } from "framer-motion";
import { Flag } from "lucide-react";
import { ANNOUNCEMENT_ICONS } from "@/components/announcementIcons";
import { Avatar } from "@/components/Avatar";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { ROLE_STYLES } from "@/components/roleStyles";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Panel } from "@/components/ui/Panel";
import { announcements } from "@/game/announcements";
import { nameOf } from "@/game/playerName";
import { ROLE_DEFINITIONS } from "@/game/roles";
import { buildTimeline } from "@/game/timeline";
import type { Winner } from "@/game/types";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

const BANNERS = {
  town: { title: "The Town wins", role: "doctor" },
  mafia: { title: "The Mafia wins", role: "mafia" },
} as const;

function WinnerBanner({ winner }: Readonly<{ winner: Winner }>) {
  const { title, role } = BANNERS[winner];
  const { Icon, text, selected } = ROLE_STYLES[role];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-6 text-center ${selected}`}
    >
      <Icon aria-hidden className={`size-12 ${text}`} />
      <h2 className="font-display text-3xl font-bold">{title}</h2>
      <p>{announcements.gameOver(winner).text}</p>
    </motion.div>
  );
}

function StoppedBanner() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-line bg-white/5 p-6 text-center">
      <Flag aria-hidden className="size-12 text-muted" />
      <h2 className="font-display text-3xl font-bold">Game over</h2>
      <p>The host ended the game early. Nobody won.</p>
    </div>
  );
}

function RoleReveal({ room }: Readonly<{ room: JoinedRoom }>) {
  return (
    <Panel title="Everyone's role">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {room.roomState.dealtUids.map((uid) => {
          const player = room.players.find((candidate) => candidate.uid === uid);
          const role = room.reveals[uid];
          const style = role === undefined ? null : ROLE_STYLES[role];
          const leftAs = room.departed[uid];
          const name = player?.name ?? leftAs ?? nameOf(room.players, uid);
          let fate: string | null = null;
          if (player?.alive === false) fate = "Eliminated";
          if (leftAs !== undefined) fate = "Left the game";

          return (
            <li
              key={uid}
              className={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 bg-black/30 p-3 text-center ${
                style?.border ?? "border-line"
              }`}
            >
              <Avatar name={name} seed={player?.avatarSeed ?? uid} />
              <span className="w-full truncate text-sm font-semibold">
                {name}
                {uid === room.uid && " (you)"}
              </span>
              {role === undefined || style === null ? (
                <span className="text-sm text-muted">Revealing…</span>
              ) : (
                <span className={`flex items-center gap-1.5 text-sm font-bold ${style.text}`}>
                  <style.Icon aria-hidden className="size-4" />
                  {ROLE_DEFINITIONS[role].label}
                </span>
              )}
              {fate !== null && <span className="text-xs text-muted">{fate}</span>}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Timeline({ room }: Readonly<{ room: JoinedRoom }>) {
  return (
    <Panel title="How it happened">
      <ol className="flex flex-col gap-4">
        {buildTimeline(room.announcements).map(({ number, entries }) => (
          <li key={number} className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-muted uppercase">Day {number}</h3>
            <ul className="flex flex-col gap-2 border-l border-line pl-3">
              {entries.map(({ id, icon, text }) => {
                const { Icon, color } = ANNOUNCEMENT_ICONS[icon];
                return (
                  <li key={id} className="flex items-start gap-3 text-sm">
                    <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${color}`} />
                    <span className="min-w-0 wrap-break-word">{text}</span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function EndScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  const newGame = useRoomStore((store) => store.newGame);
  const restarting = useAsyncTask();
  const { winner } = room.roomState;

  return (
    <div className="flex flex-col gap-4">
      {winner === null ? <StoppedBanner /> : <WinnerBanner winner={winner} />}
      {room.isHost && (
        <>
          <Button disabled={restarting.isPending} onClick={() => restarting.run(newGame)}>
            New game, same room, same players
          </Button>
          <ErrorText message={restarting.error} />
        </>
      )}
      <RoleReveal room={room} />
      <Timeline room={room} />
    </div>
  );
}
