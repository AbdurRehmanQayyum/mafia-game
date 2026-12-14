"use client";

import { Timer } from "lucide-react";
import { formatClock } from "@/components/formatClock";
import { useSecondsLeft } from "@/store/clock";

export function TimerPill({ endsAtMs }: Readonly<{ endsAtMs: number | null }>) {
  const left = useSecondsLeft(endsAtMs);
  if (left === null) return null;

  return (
    <span
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold tabular-nums ${
        left <= 5 ? "animate-pulse bg-accent-strong text-white" : "bg-white/10"
      }`}
    >
      <Timer aria-hidden className="size-4" />
      <span className="sr-only">Time left:</span>
      {formatClock(left)}
    </span>
  );
}
