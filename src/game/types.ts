export type GameMode = "quick" | "full";

export type Role = "mafia" | "doctor" | "detective" | "civilian";

export type Phase =
  | "lobby"
  | "assigned"
  | "night"
  | "dawn"
  | "discussion"
  | "vote"
  | "dusk"
  | "ended";

export type NightStep = "mafia" | "doctor" | "detective";

export type TimerKey = NightStep | "discussion" | "voting" | "lastWords";

/** Durations in seconds. */
export type PhaseTimers = Readonly<Record<TimerKey, number>>;

export type RoleCounts = Readonly<Record<Role, number>>;

export type RoomMeta = Readonly<{
  mode: GameMode;
  hostUid: string;
  createdAt: number;
  hostPlays: boolean;
  roleCounts: RoleCounts;
  timers: PhaseTimers;
}>;

export type RoomState = Readonly<{
  phase: Phase;
  /** Increments on every deal, so clients can turn their card face down again. */
  round: number;
  nightNumber: number;
  step: NightStep | null;
  timerEndsAtMs: number | null;
  /** Who received a role in the current deal. Says nothing about which role. */
  dealtUids: readonly string[];
}>;

export type Player = Readonly<{
  uid: string;
  name: string;
  avatarSeed: string;
  alive: boolean;
  connected: boolean;
  isHost: boolean;
  spectator: boolean;
}>;

/** Secret per-player data. Only its owner can ever read it. */
export type PrivateInfo = Readonly<{
  role: Role;
  mafiaTeamUids: readonly string[];
}>;
