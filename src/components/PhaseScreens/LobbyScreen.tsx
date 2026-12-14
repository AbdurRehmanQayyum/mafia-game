import { Avatar } from "@/components/Avatar";
import { HostSetupPanel } from "@/components/HostSetupPanel";
import { ROLE_STYLES } from "@/components/roleStyles";
import { ShareLinkButton } from "@/components/ShareLinkButton";
import { Panel } from "@/components/ui/Panel";
import { ROLE_DEFINITIONS, ROLES } from "@/game/roles";
import { selectParticipants } from "@/game/setup";
import type { JoinedRoom } from "@/store/roomStore";

export function LobbyScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  const participants = selectParticipants(room.players, room.meta.hostPlays);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,62fr)_minmax(0,38fr)]">
      <Panel title="Waiting room">
        <p className="text-sm text-muted">
          {room.meta.mode === "quick" ? "Quick Assign" : "Full Game"} · {participants.length}{" "}
          playing
        </p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {participants.map((player) => (
            <li
              key={player.uid}
              className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-black/20 p-2"
            >
              <Avatar name={player.name} seed={player.avatarSeed} />
              <span className="truncate text-sm font-medium">{player.name}</span>
            </li>
          ))}
        </ul>
        <ShareLinkButton code={room.code} appearance="button" />
      </Panel>

      {room.isHost ? (
        <HostSetupPanel room={room} />
      ) : (
        <Panel title="Roles in this game">
          <ul className="flex flex-col gap-2">
            {ROLES.map((role) => (
              <li
                key={role}
                className={`flex items-center justify-between ${ROLE_STYLES[role].text}`}
              >
                <span className="font-medium">{ROLE_DEFINITIONS[role].label}</span>
                <span className="tabular-nums">{room.meta.roleCounts[role]}</span>
              </li>
            ))}
          </ul>
          <p role="status" className="text-sm text-muted">
            Waiting for the host to start…
          </p>
        </Panel>
      )}
    </div>
  );
}
