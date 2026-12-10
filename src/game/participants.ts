import type { Player } from "./types";

export function livingParticipants(
  players: readonly Player[],
  dealtUids: readonly string[],
): readonly Player[] {
  return players.filter((player) => player.alive && dealtUids.includes(player.uid));
}
