import Link from "next/link";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { TopHatIcon } from "@/components/TopHatIcon";
import type { Phase } from "@/game/types";

const PHASE_LABELS: Readonly<Record<Phase, string>> = {
  lobby: "Lobby",
  assigned: "Roles dealt",
  night: "Night",
  dawn: "Dawn",
  discussion: "Discussion",
  vote: "Voting",
  dusk: "Dusk",
  ended: "Game over",
};

export function RoomHeader({ code, phase }: Readonly<{ code: string; phase: Phase }>) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <Link href="/" className="flex min-h-11 items-center gap-2">
        <TopHatIcon className="size-8" />
        <span className="font-display text-lg font-bold">Mafia Night</span>
      </Link>
      <div className="flex items-center gap-2">
        <ShareLinkButton code={code} appearance="chip" />
        <span className="rounded-full bg-accent/15 px-3 py-1.5 text-xs font-semibold tracking-wide uppercase">
          {PHASE_LABELS[phase]}
        </span>
      </div>
    </header>
  );
}
