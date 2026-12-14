import type { GameMode, PhaseTimers, RoleCounts } from "./types";

/** 32 symbols: A-Z and 0-9 without the look-alikes 0, O, 1 and I. */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 4;
export const PLAYER_NAME_MAX_LENGTH = 20;

export const MAX_PLAYERS = 20;
export const MIN_TIMER_SECONDS = 5;
export const MAX_TIMER_SECONDS = 600;
/** How many announcements the feed keeps. */
export const ANNOUNCEMENT_FEED_SIZE = 8;
export const CHAT_MAX_LENGTH = 200;
export const CHAT_MIN_INTERVAL_MS = 1_000;
/** How many messages a client loads. */
export const CHAT_HISTORY_SIZE = 100;
/** A vote for nobody. */
export const ABSTAIN = "abstain";
/** A player gone this long is out of the game. */
export const PLAYER_OFFLINE_LIMIT_MS = 30_000;
/** A host gone this long pauses the game on everyone's screen. */
export const HOST_OFFLINE_LIMIT_MS = 60_000;
/** What the host's "+30s" button adds. */
export const TIMER_EXTENSION_MS = 30_000;
export const MIN_PLAYERS: Readonly<Record<GameMode, number>> = { full: 5, quick: 3 };

export const DEFAULT_ROLE_COUNTS: RoleCounts = {
  mafia: 1,
  doctor: 1,
  detective: 1,
  civilian: 2,
};

export const DEFAULT_TIMERS: PhaseTimers = {
  mafia: 30,
  doctor: 20,
  detective: 20,
  discussion: 120,
  voting: 30,
  lastWords: 10,
};
