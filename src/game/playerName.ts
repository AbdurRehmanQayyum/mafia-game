import { PLAYER_NAME_MAX_LENGTH } from "./constants";
import type { Player } from "./types";

export function nameOf(players: readonly Player[], uid: string): string {
  return players.find((player) => player.uid === uid)?.name ?? "A player who left";
}

/** Returns the trimmed, length-capped display name, or null when nothing is left. */
export function parsePlayerName(input: string): string | null {
  const name = input.replace(/\s+/g, " ").trim().slice(0, PLAYER_NAME_MAX_LENGTH).trim();
  return name.length > 0 ? name : null;
}
