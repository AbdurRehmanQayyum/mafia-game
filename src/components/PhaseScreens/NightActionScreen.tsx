"use client";

import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { PlayerCard } from "@/components/PlayerCard";
import { ROLE_STYLES } from "@/components/roleStyles";
import { StageTimer } from "@/components/StageTimer";
import { ErrorText } from "@/components/ui/ErrorText";
import { Panel } from "@/components/ui/Panel";
import { nameOf } from "@/game/playerName";
import { nightTargets } from "@/game/targets";
import type { NightStep, PrivateInfo } from "@/game/types";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

const TITLES: Readonly<Record<NightStep, string>> = {
  mafia: "Choose tonight's victim",
  doctor: "Choose someone to save",
  detective: "Who do you think is Mafia?",
};

const HINTS: Readonly<Record<NightStep, string>> = {
  mafia: "Every Mafia must pick the same player, or nobody dies tonight.",
  doctor: "You may save yourself, but not the same player two nights in a row.",
  detective: "One check per night. Only you see the answer.",
};

type NightActionScreenProps = Readonly<{
  room: JoinedRoom;
  step: NightStep;
  info: PrivateInfo;
}>;

export function NightActionScreen({ room, step, info }: NightActionScreenProps) {
  const pickTarget = useRoomStore((store) => store.pickTarget);
  const picking = useAsyncTask();

  const chosenUid = room.ownAction?.targetUid ?? null;
  const verdict = room.ownAction?.verdict ?? null;
  const isLocked = step === "detective" && chosenUid !== null;
  const targets = nightTargets(step, room.uid, info, room.roomState, room.players);

  function captionFor(uid: string, blockedReason: string | null): string | null {
    const pickedBy = room.teamPicks
      .filter((pick) => pick.targetUid === uid && pick.actorUid !== room.uid)
      .map((pick) => nameOf(room.players, pick.actorUid));
    return pickedBy.length > 0 ? `Picked by ${pickedBy.join(", ")}` : blockedReason;
  }

  return (
    <Panel title={TITLES[step]}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">{HINTS[step]}</p>
        <StageTimer
          endsAtMs={room.roomState.timerEndsAtMs}
          totalSeconds={room.meta.timers[step]}
        />
      </div>

      {step === "detective" && chosenUid !== null && (
        <p
          role="status"
          className={`rounded-xl border-2 p-4 text-center ${
            verdict === true ? "border-doctor bg-doctor/15" : "border-line bg-white/5"
          }`}
        >
          {verdict === null ? (
            "Checking…"
          ) : (
            <>
              <strong className="block font-display text-2xl">
                {verdict ? "CORRECT" : "WRONG"}
              </strong>
              {nameOf(room.players, chosenUid)} {verdict ? "is" : "is not"} Mafia.
            </>
          )}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {targets.map(({ player, isTeammate, blockedReason }) => (
          <li key={player.uid} className="min-w-0">
            <PlayerCard
              player={player}
              isSelf={player.uid === room.uid}
              isSelected={player.uid === chosenUid}
              isTeammate={isTeammate}
              disabled={blockedReason !== null || isLocked || picking.isPending}
              caption={captionFor(player.uid, blockedReason)}
              selectedClasses={ROLE_STYLES[step].selected}
              onSelect={() => picking.run(() => pickTarget(player.uid))}
            />
          </li>
        ))}
      </ul>
      <ErrorText message={picking.error} />
    </Panel>
  );
}
