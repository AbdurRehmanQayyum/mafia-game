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
  /** Set once the game has ended. */
  winner: Winner | null;
}>;

export type Winner = "town" | "mafia";

/** Roles that have become public: the voted-out during play, everyone at the end. */
export type Reveals = Readonly<Record<string, Role>>;

/** Voter uid to the uid they chose, or to an abstention. */
export type Ballots = Readonly<Record<string, string>>;

/** The public record of the latest vote, written only after it has closed. */
export type Tally = Readonly<{
  day: number;
  condemnedUid: string | null;
  ballots: Ballots;
}>;

export type ChatKind = "player" | "lastwords";

export type ChatMessage = Readonly<{
  id: string;
  uid: string;
  name: string;
  text: string;
  ts: number;
  kind: ChatKind;
}>;

export type Player = Readonly<{
  uid: string;
  name: string;
  avatarSeed: string;
  alive: boolean;
  connected: boolean;
  /** When the connection last dropped, by the server's clock. */
  disconnectedAtMs: number | null;
  isHost: boolean;
  spectator: boolean;
}>;

/** Players who left or were removed from this game: uid to the name they had. */
export type Departed = Readonly<Record<string, string>>;

/** A Doctor's earlier protection, which they may not repeat the following night. */
export type LastSave = Readonly<{ targetUid: string; night: number }>;

/** Secret per-player data. Only its owner can ever read it. */
export type PrivateInfo = Readonly<{
  role: Role;
  mafiaTeamUids: readonly string[];
  lastSave: LastSave | null;
}>;

/** What one player has done during their night step. */
export type NightAction = Readonly<{
  actorUid: string;
  targetUid: string | null;
  /** When the current target was chosen, in server time. */
  pickedAtMs: number | null;
  /** Detective only. The database rejects a value that contradicts the deal. */
  verdict: boolean | null;
}>;

export type NightActions = Readonly<Record<NightStep, readonly NightAction[]>>;

/** The engine's working notes for the running game. Only the host can read them. */
export type HostNotes = Readonly<{
  /** The Mafia's agreed victim, fixed when their step ends. */
  lockedKillUid: string | null;
  lastSaves: Readonly<Record<string, LastSave>>;
}>;

export type AnnouncementIcon = "kill" | "save" | "detective" | "day" | "night" | "vote" | "info";

export type AnnouncementDraft = Readonly<{
  /** Unique within one night, so writing it twice cannot duplicate it. */
  key: string;
  icon: AnnouncementIcon;
  text: string;
}>;

export type Announcement = Readonly<{
  id: string;
  icon: AnnouncementIcon;
  text: string;
  ts: number;
}>;
