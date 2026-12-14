import { Moon, Sun, Sunrise, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { TimerPill } from "@/components/TimerPill";
import { TopHatIcon } from "@/components/TopHatIcon";
import type { Phase } from "@/game/types";

type PhaseBadge = Readonly<{ label: string; Icon: LucideIcon | null }>;

const PHASE_BADGES: Readonly<Record<Phase, PhaseBadge>> = {
  lobby: { label: "Lobby", Icon: null },
  assigned: { label: "Roles dealt", Icon: null },
  night: { label: "Night", Icon: Moon },
  dawn: { label: "Dawn", Icon: Sunrise },
  discussion: { label: "Discussion", Icon: Sun },
  vote: { label: "Voting", Icon: Sun },
  dusk: { label: "Dusk", Icon: Sunrise },
  ended: { label: "Game over", Icon: null },
};

type RoomHeaderProps = Readonly<{ code: string; phase: Phase; deadline: number | null }>;

export function RoomHeader({ code, phase, deadline }: RoomHeaderProps) {
  const { label, Icon } = PHASE_BADGES[phase];

  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <Link href="/" className="flex min-h-11 items-center gap-2">
        <TopHatIcon className="size-8" />
        <span className="font-display text-lg font-bold">Mafia Night</span>
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <ShareLinkButton code={code} appearance="chip" />
        <span className="flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1.5 text-xs font-semibold tracking-wide uppercase">
          {Icon !== null && <Icon aria-hidden className="size-4" />}
          {label}
        </span>
        <TimerPill endsAtMs={deadline} />
      </div>
    </header>
  );
}
