import { Timer } from "lucide-react";
import { Stepper } from "@/components/ui/Stepper";
import { MAX_TIMER_SECONDS, MIN_TIMER_SECONDS } from "@/game/constants";
import { adjustTimer } from "@/game/setup";
import type { PhaseTimers, TimerKey } from "@/game/types";

type TimerField = Readonly<{ key: TimerKey; label: string; stepSeconds: number }>;

const FIELDS: readonly TimerField[] = [
  { key: "mafia", label: "Mafia turn", stepSeconds: 5 },
  { key: "doctor", label: "Doctor turn", stepSeconds: 5 },
  { key: "detective", label: "Detective turn", stepSeconds: 5 },
  { key: "discussion", label: "Discussion", stepSeconds: 15 },
  { key: "voting", label: "Voting", stepSeconds: 5 },
  { key: "lastWords", label: "Last words", stepSeconds: 5 },
];

type TimerSettingsProps = Readonly<{
  timers: PhaseTimers;
  onChange: (timers: PhaseTimers) => void;
}>;

export function TimerSettings({ timers, onChange }: TimerSettingsProps) {
  return (
    <details className="border-t border-line pt-3">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
        <Timer aria-hidden className="size-4" />
        Timers (seconds)
      </summary>
      <ul className="mt-2 flex flex-col gap-2">
        {FIELDS.map(({ key, label, stepSeconds }) => (
          <Stepper
            key={key}
            name={`${label} timer`}
            label={<span className="text-sm font-medium">{label}</span>}
            value={timers[key]}
            canDecrease={timers[key] > MIN_TIMER_SECONDS}
            canIncrease={timers[key] < MAX_TIMER_SECONDS}
            onStep={(delta) => onChange(adjustTimer(timers, key, delta * stepSeconds))}
          />
        ))}
      </ul>
    </details>
  );
}
