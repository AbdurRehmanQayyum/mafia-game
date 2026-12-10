/**
 * Runs the game from the host's browser. What it reads stays in this closure: it is
 * never put in the store, so no screen can show it.
 */
import { planNextMove } from "@/game/engine";
import type { HostNotes, NightActions, Player, RoomMeta, RoomState } from "@/game/types";
import { subscribeHostNotes, subscribeNightActions, writeMove } from "@/repo/engineRepo";
import { subscribeMeta, subscribePlayers, subscribeState } from "@/repo/roomRepo";
import { serverNow } from "@/store/clock";
import { describeError } from "@/store/errors";

const TICK_MS = 500;

export function runHostEngine(code: string, onProblem: (problem: string | null) => void) {
  let meta: RoomMeta | null = null;
  let state: RoomState | null = null;
  let players: readonly Player[] | null = null;
  let actions: NightActions | null = null;
  let notes: HostNotes | null = null;
  let isWriting = false;

  const onError = (error: Error) => onProblem(describeError(error));
  const unsubscribers = [
    subscribeMeta(code, (next) => (meta = next), onError),
    subscribeState(code, (next) => (state = next), onError),
    subscribePlayers(code, (next) => (players = next), onError),
    subscribeNightActions(code, (next) => (actions = next), onError),
    subscribeHostNotes(code, (next) => (notes = next), onError),
  ];

  // Moves are planned on a timer, never from inside a listener, so that every listener
  // has caught up with the previous write first.
  async function tick() {
    if (isWriting || !meta || !state || !players || !actions || !notes) return;

    const now = serverNow();
    const move = planNextMove({
      now,
      state,
      players,
      actions,
      notes,
      roleCounts: meta.roleCounts,
      timers: meta.timers,
      // Nothing can eliminate a Mafia yet: they cannot target each other.
      mafiaAlive: meta.roleCounts.mafia,
    });
    if (move === null) return;

    isWriting = true;
    try {
      await writeMove(code, move, { nightNumber: state.nightNumber, now });
      onProblem(null);
    } catch (error) {
      onProblem(describeError(error));
    } finally {
      isWriting = false;
    }
  }

  const timer = setInterval(() => void tick(), TICK_MS);

  return () => {
    clearInterval(timer);
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}
