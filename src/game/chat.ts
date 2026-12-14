import { CHAT_MAX_LENGTH } from "./constants";
import type { Player, RoomState } from "./types";

/** Trimmed and length-capped, or null when there is nothing to send. */
export function parseChatText(input: string): string | null {
  const text = input.replace(/\s+/g, " ").trim().slice(0, CHAT_MAX_LENGTH).trim();
  return text.length > 0 ? text : null;
}

/** Why this player cannot type right now, or null if they can. The rules agree. */
export function chatBlockedReason(state: RoomState, player: Player | undefined): string | null {
  if (state.phase === "ended") return "The game is over.";
  if (player === undefined || !state.dealtUids.includes(player.uid)) {
    return "Spectators can read, but not chat.";
  }
  if (!player.alive) return "You were eliminated, so you can only watch.";
  if (state.phase === "vote") return "Chat is locked while the town votes.";
  if (state.phase !== "discussion") return "Chat opens during the day's discussion.";
  return null;
}
