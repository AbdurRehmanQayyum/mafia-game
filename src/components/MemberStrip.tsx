import { Check, Crown, Eye, Skull } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import type { Player } from "@/game/types";

/** Living players first, then the eliminated, then spectators. */
function seatRank(player: Player): number {
  if (player.spectator) return 2;
  return player.alive ? 0 : 1;
}

function compareSeats(a: Player, b: Player): number {
  return (
    seatRank(a) - seatRank(b) ||
    Number(b.isHost) - Number(a.isHost) ||
    a.name.localeCompare(b.name)
  );
}

type MemberStripProps = Readonly<{
  players: readonly Player[];
  selfUid: string;
  dealtUids: readonly string[];
}>;

export function MemberStrip({ players, selfUid, dealtUids }: MemberStripProps) {
  return (
    <ul
      aria-label="Players in this room"
      className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
    >
      {players.toSorted(compareSeats).map((player) => (
        <li
          key={player.uid}
          className={`flex shrink-0 items-center gap-2 rounded-full border bg-panel py-1 pr-3 pl-1 ${
            player.uid === selfUid ? "border-white/30" : "border-line"
          } ${player.alive ? "" : "pointer-events-none opacity-40 grayscale"}`}
        >
          <span className="relative">
            <Avatar name={player.name} seed={player.avatarSeed} />
            {!player.connected && (
              <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-base bg-slate-500">
                <span className="sr-only">Offline</span>
              </span>
            )}
          </span>
          <span className="max-w-28 truncate text-sm font-medium">{player.name}</span>
          {player.isHost && <Crown aria-label="Host" className="size-4 text-detective" />}
          {!player.alive && <Skull aria-label="Eliminated" className="size-4" />}
          {player.spectator && <Eye aria-label="Spectator" className="size-4 text-muted" />}
          {dealtUids.includes(player.uid) && (
            <Check aria-label="Role dealt" className="size-4 text-doctor" />
          )}
        </li>
      ))}
    </ul>
  );
}
