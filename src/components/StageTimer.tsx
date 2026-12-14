"use client";

import { formatClock } from "@/components/formatClock";
import { useSecondsLeft } from "@/store/clock";

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type StageTimerProps = Readonly<{ endsAtMs: number | null; totalSeconds: number }>;

/** The large countdown ring. Turns red and pulses in the last five seconds. */
export function StageTimer({ endsAtMs, totalSeconds }: StageTimerProps) {
  const left = useSecondsLeft(endsAtMs);
  if (left === null) return null;
  const remaining = Math.min(1, left / totalSeconds);

  return (
    <div
      role="timer"
      aria-label={`${left} seconds left`}
      className={`relative size-28 shrink-0 ${left <= 5 ? "animate-pulse text-accent" : "text-ink"}`}
    >
      <svg viewBox="0 0 100 100" aria-hidden className="size-full -rotate-90">
        <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="7" className="stroke-white/10" />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - remaining)}
          className="transition-[stroke-dashoffset] duration-500 ease-linear"
        />
      </svg>
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center text-4xl font-bold tabular-nums"
      >
        {formatClock(left)}
      </span>
    </div>
  );
}
