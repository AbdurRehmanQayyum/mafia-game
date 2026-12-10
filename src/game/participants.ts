import { HOST_OFFLINE_LIMIT_MS } from "./constants";
import type { Player } from "./types";

export function livingParticipants(
  players: readonly Player[],
  dealtUids: readonly string[],
): readonly Player[] {
  return players.filter((player) => player.alive && dealtUids.includes(player.uid));
}

/**
 * Whether this player's device locking would hurt a running game: either it runs the game,
 * or they are still in it and can be dropped for being away.
 */
export function mustStayAwake(player: Player, dealtUids: readonly string[]): boolean {
  return player.isHost || (player.alive && dealtUids.includes(player.uid));
}

/** When the host's absence pauses the game, or null while they are connected. */
export function hostPauseAt(players: readonly Player[]): number | null {
  const host = players.find((player) => player.isHost);
  if (host === undefined || host.connected || host.disconnectedAtMs === null) return null;
  return host.disconnectedAtMs + HOST_OFFLINE_LIMIT_MS;
}
