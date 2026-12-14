"use client";

import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { PlayerCard } from "@/components/PlayerCard";
import { StageTimer } from "@/components/StageTimer";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Panel } from "@/components/ui/Panel";
import { ABSTAIN } from "@/game/constants";
import { livingParticipants } from "@/game/participants";
import { canVote } from "@/game/vote";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

export function VotePanel({ room }: Readonly<{ room: JoinedRoom }>) {
  const castVote = useRoomStore((store) => store.castVote);
  const voting = useAsyncTask();

  const self = room.players.find((player) => player.uid === room.uid);
  const mayVote = canVote(room.roomState, self);
  const disabled = !mayVote || voting.isPending;
  const hasAbstained = room.ownVote === ABSTAIN;

  return (
    <Panel title="Who should go?">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          {mayVote
            ? "Votes stay hidden until voting closes. You can change yours until then."
            : "The town is voting. Only living players have a say."}
        </p>
        <StageTimer
          endsAtMs={room.roomState.timerEndsAtMs}
          totalSeconds={room.meta.timers.voting}
        />
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {livingParticipants(room.players, room.roomState.dealtUids).map((player) => {
          const isChosen = room.ownVote === player.uid;
          return (
            <li key={player.uid} className="min-w-0">
              <PlayerCard
                player={player}
                isSelf={player.uid === room.uid}
                isSelected={isChosen}
                isTeammate={false}
                disabled={disabled}
                caption={isChosen ? "Your vote" : null}
                selectedClasses="border-accent bg-accent/20"
                onSelect={() => voting.run(() => castVote(player.uid))}
              />
            </li>
          );
        })}
      </ul>

      <Button
        variant="secondary"
        aria-pressed={hasAbstained}
        disabled={disabled}
        onClick={() => voting.run(() => castVote(ABSTAIN))}
        className={hasAbstained ? "border-2 border-accent!" : ""}
      >
        {hasAbstained ? "Abstaining" : "Abstain"}
      </Button>
      <ErrorText message={voting.error} />
    </Panel>
  );
}
