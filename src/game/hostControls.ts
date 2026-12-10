/** What the host may do at each point of a game. */
import { TIMER_EXTENSION_MS } from "./constants";
import { isGameInProgress } from "./setup";
import type { Departed, GameMode, Phase, Player, RoomState } from "./types";

export type HostControlSet = Readonly<{
  canSkip: boolean;
  canExtend: boolean;
  canEnd: boolean;
  canRestart: boolean;
}>;

export function hostControlsFor(mode: GameMode, phase: Phase): HostControlSet {
  const isRunning = isGameInProgress(mode, phase);
  return {
    canSkip: isRunning,
    // Only the day is worth extending: the night's turns end as soon as they are taken.
    canExtend: phase === "discussion" || phase === "vote",
    canEnd: isRunning,
    canRestart: phase === "ended",
  };
}

/** What removing a player has to record, given where the game is. */
export function removalEffects(
  mode: GameMode,
  state: RoomState,
  player: Player,
  departed: Departed,
): Readonly<{ recordDeparture: boolean; announce: boolean }> {
  const wasInGame =
    (isGameInProgress(mode, state.phase) || state.phase === "ended") &&
    state.dealtUids.includes(player.uid) &&
    departed[player.uid] === undefined;
  return {
    recordDeparture: wasInGame,
    announce: wasInGame && player.alive && isGameInProgress(mode, state.phase),
  };
}

/** A later deadline, counted from now if the old one has already passed. */
export function extendedDeadline(endsAtMs: number, now: number): number {
  return Math.max(endsAtMs, now) + TIMER_EXTENSION_MS;
}
