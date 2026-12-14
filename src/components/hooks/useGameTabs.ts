"use client";

import { useState } from "react";
import type { Phase } from "@/game/types";
import { serverNow } from "@/store/clock";
import type { JoinedRoom } from "@/store/roomStore";

export type GameTab = "game" | "chat" | "announcements";

/** The phone layout's tabs: which one is open, and how much is new in the others. */
export function useGameTabs(room: JoinedRoom) {
  const { phase } = room.roomState;
  const [choice, setChoice] = useState<{ tab: GameTab; phase: Phase }>({ tab: "game", phase });
  // Each new phase brings the player back to the game, where the vote or their turn is.
  const active = choice.phase === phase ? choice.tab : "game";

  const [seen, setSeen] = useState(() => {
    const now = serverNow();
    return { chat: now, announcements: now };
  });
  const latest = {
    chat: room.chat.at(-1)?.ts ?? 0,
    announcements: room.announcements[0]?.ts ?? 0,
  };
  if (active !== "game" && latest[active] > seen[active]) {
    setSeen({ ...seen, [active]: latest[active] });
  }

  const unread: Readonly<Record<GameTab, number>> = {
    game: 0,
    chat: room.chat.filter(({ uid, ts }) => uid !== room.uid && ts > seen.chat).length,
    announcements: room.announcements.filter(({ ts }) => ts > seen.announcements).length,
  };

  return { active, unread, select: (tab: GameTab) => setChoice({ tab, phase }) };
}
