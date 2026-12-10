import { StageTimer } from "@/components/StageTimer";
import { TallyBreakdown } from "@/components/TallyBreakdown";
import { Panel } from "@/components/ui/Panel";
import { aftermathMs, DUSK_MS } from "@/game/engine";
import { verdictOf } from "@/game/timeline";
import type { JoinedRoom } from "@/store/roomStore";

export function DuskScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  const day = room.roomState.nightNumber;
  const tally = room.tally?.day === day ? room.tally : null;
  const verdict = verdictOf(room.announcements, day);
  const someoneOut = tally !== null && tally.condemnedUid !== null;

  return (
    <Panel title="The town has voted">
      <div className="flex flex-col items-center gap-4 text-center">
        <StageTimer
          endsAtMs={room.roomState.timerEndsAtMs}
          totalSeconds={aftermathMs(DUSK_MS, someoneOut, room.meta.timers) / 1000}
        />
        <p role="status" className="text-lg font-semibold wrap-break-word">
          {verdict?.text ?? "Counting the votes…"}
        </p>
        {tally !== null && <TallyBreakdown tally={tally} players={room.players} />}
      </div>
    </Panel>
  );
}
