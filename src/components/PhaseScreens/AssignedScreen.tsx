import { HostSetupPanel } from "@/components/HostSetupPanel";
import { RoleCard } from "@/components/RoleCard";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import type { JoinedRoom } from "@/store/roomStore";

function OwnSeat({ room }: Readonly<{ room: JoinedRoom }>) {
  if (!room.roomState.dealtUids.includes(room.uid)) {
    return (
      <Panel title={room.isHost ? "Roles are dealt" : "No card this round"}>
        <p className="text-sm text-muted">
          {room.isHost
            ? "You're organising this round. Nobody's role is visible to you."
            : "You weren't in the last deal. Ask your host to reshuffle."}
        </p>
      </Panel>
    );
  }

  if (room.ownRole === null) return <Skeleton className="h-104 w-full max-w-72" />;

  const teammateNames = room.ownRole.mafiaTeamUids.map(
    (uid) => room.players.find((player) => player.uid === uid)?.name ?? "A player who left",
  );

  // Keyed by round so a reshuffle always starts face down.
  return (
    <RoleCard key={room.roomState.round} info={room.ownRole} teammateNames={teammateNames} />
  );
}

export function AssignedScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  return (
    <div
      className={
        room.isHost
          ? "grid items-start gap-4 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]"
          : undefined
      }
    >
      {/* Needs a definite width, or the card shrinks to its longest word. */}
      <div className="flex w-full justify-center py-2">
        <OwnSeat room={room} />
      </div>
      {room.isHost && <HostSetupPanel room={room} />}
    </div>
  );
}
