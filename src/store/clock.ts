import { useSyncExternalStore } from "react";

const TICK_MS = 250;

let offsetMs = 0;

export function setServerOffset(next: number) {
  offsetMs = next;
}

export function serverNow(): number {
  return Date.now() + offsetMs;
}

function subscribeTick(onTick: () => void) {
  const id = setInterval(onTick, TICK_MS);
  return () => clearInterval(id);
}

/** Whole seconds until a server-time deadline, or null when nothing is being timed. */
export function useSecondsLeft(endsAtMs: number | null): number | null {
  return useSyncExternalStore(
    subscribeTick,
    () => (endsAtMs === null ? null : Math.max(0, Math.ceil((endsAtMs - serverNow()) / 1000))),
    () => null,
  );
}
