"use client";

import { Gavel, MessageSquare } from "lucide-react";
import { useState } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { TallyBreakdown } from "@/components/TallyBreakdown";
import { ABSTAIN } from "@/game/constants";
import { nameOf } from "@/game/playerName";
import type { JoinedRoom } from "@/store/roomStore";

const TABS = [
  { id: "chat", label: "Chat", Icon: MessageSquare },
  { id: "votes", label: "Votes", Icon: Gavel },
] as const;

type Tab = (typeof TABS)[number]["id"];

function VoteRecord({ room }: Readonly<{ room: JoinedRoom }>) {
  if (room.roomState.phase === "vote") {
    const { ownVote } = room;
    return (
      <div className="flex flex-col gap-2 text-sm">
        <p>Votes stay hidden until voting closes.</p>
        {ownVote !== null && (
          <p className="font-semibold">
            {ownVote === ABSTAIN
              ? "You are abstaining."
              : `You voted for ${nameOf(room.players, ownVote)}.`}
          </p>
        )}
      </div>
    );
  }

  if (room.tally === null) return <p className="text-sm text-muted">No vote has been held yet.</p>;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-bold text-muted uppercase">Day {room.tally.day}</h3>
      <TallyBreakdown tally={room.tally} players={room.players} />
    </div>
  );
}

export function SidePanel({ room }: Readonly<{ room: JoinedRoom }>) {
  const [tab, setTab] = useState<Tab>("chat");

  return (
    <section
      aria-label="Chat and votes"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-panel p-4 backdrop-blur-sm"
    >
      <div className="grid grid-cols-2 gap-2">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition ${
              tab === id
                ? "border-white/25 bg-white/10"
                : "border-transparent text-muted hover:bg-white/5"
            }`}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </button>
        ))}
      </div>
      {tab === "chat" ? <ChatPanel room={room} /> : <VoteRecord room={room} />}
    </section>
  );
}
