"use client";

import { Megaphone, MessageSquare, Swords } from "lucide-react";
import type { GameTab } from "@/components/hooks/useGameTabs";

const TABS = [
  { id: "game", label: "Game", Icon: Swords },
  { id: "chat", label: "Chat", Icon: MessageSquare },
  { id: "announcements", label: "Announcements", Icon: Megaphone },
] as const;

type BottomTabsProps = Readonly<{
  active: GameTab;
  unread: Readonly<Record<GameTab, number>>;
  onSelect: (tab: GameTab) => void;
}>;

/** Phones show one section at a time. Wider screens show them all, so this hides. */
export function BottomTabs({ active, unread, onSelect }: BottomTabsProps) {
  return (
    <nav
      aria-label="Game sections"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-line bg-[#11141d] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-current={active === id ? "page" : undefined}
          onClick={() => onSelect(id)}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 text-xs font-semibold ${
            active === id ? "border-accent text-ink" : "border-transparent text-muted"
          }`}
        >
          <span className="relative">
            <Icon aria-hidden className="size-5" />
            {unread[id] > 0 && (
              <span className="absolute -top-2 left-3 min-w-5 rounded-full bg-accent-strong px-1 text-center text-[0.6875rem] leading-5 text-white">
                {unread[id] > 9 ? "9+" : unread[id]}
                <span className="sr-only"> new</span>
              </span>
            )}
          </span>
          {label}
        </button>
      ))}
    </nav>
  );
}
