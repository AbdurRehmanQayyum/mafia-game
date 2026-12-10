import { ANNOUNCEMENT_ICONS } from "@/components/announcementIcons";
import { StageTimer } from "@/components/StageTimer";
import { Panel } from "@/components/ui/Panel";
import { DAWN_MS, nightReport } from "@/game/engine";
import type { JoinedRoom } from "@/store/roomStore";

/** Dawn and discussion: what happened overnight, with the clock running. */
export function DaylightScreen({ room }: Readonly<{ room: JoinedRoom }>) {
  const isDawn = room.roomState.phase === "dawn";
  const report = nightReport(room.announcements, room.roomState.nightNumber);

  return (
    <Panel title={isDawn ? "Dawn breaks" : "The town is awake"}>
      <div className="flex flex-col items-center gap-4 text-center">
        <StageTimer
          endsAtMs={room.roomState.timerEndsAtMs}
          totalSeconds={isDawn ? DAWN_MS / 1000 : room.meta.timers.discussion}
        />
        <ul className="flex flex-col gap-3">
          {report.map(({ id, icon, text }) => {
            const { Icon, color } = ANNOUNCEMENT_ICONS[icon];
            return (
              <li key={id} className="flex items-center justify-center gap-3 text-lg font-semibold">
                <Icon aria-hidden className={`size-6 shrink-0 ${color}`} />
                {text}
              </li>
            );
          })}
        </ul>
        {!isDawn && (
          <p className="text-sm text-muted">
            Talk it over out loud. Night falls again when the timer ends.
          </p>
        )}
      </div>
    </Panel>
  );
}
