/** Narrows untrusted database values into domain types. */
import { DEFAULT_ROLE_COUNTS, DEFAULT_TIMERS } from "@/game/constants";
import { NIGHT_STEPS } from "@/game/engine";
import { ROLES } from "@/game/roles";
import type {
  Announcement,
  AnnouncementIcon,
  Ballots,
  ChatKind,
  ChatMessage,
  Departed,
  GameMode,
  HostNotes,
  LastSave,
  NightAction,
  NightActions,
  Phase,
  Player,
  PrivateInfo,
  Reveals,
  RoomMeta,
  RoomState,
  Tally,
  Winner,
} from "@/game/types";

type UnknownRecord = Readonly<Record<string, unknown>>;

const GAME_MODES: readonly GameMode[] = ["quick", "full"];
const WINNERS: readonly Winner[] = ["town", "mafia"];
const CHAT_KINDS: readonly ChatKind[] = ["player", "lastwords"];
const ANNOUNCEMENT_ICONS: readonly AnnouncementIcon[] = [
  "kill",
  "save",
  "detective",
  "day",
  "night",
  "vote",
  "info",
];
const PHASES: readonly Phase[] = [
  "lobby",
  "assigned",
  "night",
  "dawn",
  "discussion",
  "vote",
  "dusk",
  "ended",
];

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === "object" && value !== null ? (value as UnknownRecord) : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asMember<T extends string>(value: unknown, members: readonly T[]): T | null {
  return members.find((member) => member === value) ?? null;
}

function keysOf(value: unknown): string[] {
  return Object.keys(asRecord(value) ?? {});
}

/** Parses every child of a node, dropping the ones that don't parse. */
function parseEach<T>(value: unknown, parse: (entry: unknown) => T | null): Record<string, T> {
  return Object.fromEntries(
    Object.entries(asRecord(value) ?? {}).flatMap(([key, entry]) => {
      const parsed = parse(entry);
      return parsed === null ? [] : [[key, parsed]];
    }),
  );
}

function withNumberOverrides<K extends string>(
  defaults: Readonly<Record<K, number>>,
  value: unknown,
): Record<K, number> {
  const record = asRecord(value) ?? {};
  const result: Record<K, number> = { ...defaults };
  for (const key of Object.keys(defaults) as K[]) {
    result[key] = asNumber(record[key]) ?? defaults[key];
  }
  return result;
}

export function parseMode(value: unknown): GameMode | null {
  return asMember(value, GAME_MODES);
}

export function parsePhase(value: unknown): Phase | null {
  return asMember(value, PHASES);
}

export function parseMeta(value: unknown): RoomMeta | null {
  const record = asRecord(value);
  const mode = asMember(record?.mode, GAME_MODES);
  const hostUid = asString(record?.hostUid);
  if (record === null || mode === null || hostUid === null) return null;

  return {
    mode,
    hostUid,
    createdAt: asNumber(record.createdAt) ?? 0,
    hostPlays: record.hostPlays === true,
    roleCounts: withNumberOverrides(DEFAULT_ROLE_COUNTS, record.roleCounts),
    timers: withNumberOverrides(DEFAULT_TIMERS, record.timers),
  };
}

export function parseState(value: unknown): RoomState | null {
  const record = asRecord(value);
  const phase = asMember(record?.phase, PHASES);
  if (record === null || phase === null) return null;

  return {
    phase,
    round: asNumber(record.round) ?? 0,
    nightNumber: asNumber(record.nightNumber) ?? 0,
    step: asMember(record.step, NIGHT_STEPS),
    timerEndsAtMs: asNumber(record.timerEndsAtMs),
    dealtUids: keysOf(record.dealtUids),
    winner: asMember(record.winner, WINNERS),
  };
}

export function parsePlayer(uid: string, value: unknown): Player | null {
  const record = asRecord(value);
  const name = asString(record?.name);
  if (record === null || name === null) return null;

  return {
    uid,
    name,
    avatarSeed: asString(record.avatarSeed) ?? name,
    alive: record.alive === true,
    connected: record.connected === true,
    disconnectedAtMs: asNumber(record.disconnectedAt),
    isHost: record.isHost === true,
    spectator: record.spectator === true,
  };
}

export function parsePlayers(value: unknown): Player[] {
  return Object.entries(asRecord(value) ?? {}).flatMap(([uid, entry]) => {
    const player = parsePlayer(uid, entry);
    return player === null ? [] : [player];
  });
}

export function parsePrivateInfo(value: unknown): PrivateInfo | null {
  const record = asRecord(value);
  const role = asMember(record?.role, ROLES);
  if (record === null || role === null) return null;

  return {
    role,
    mafiaTeamUids: keysOf(record.mafiaTeamUids),
    lastSave: parseLastSave(record.lastSave),
  };
}

function parseLastSave(value: unknown): LastSave | null {
  const record = asRecord(value);
  const targetUid = asString(record?.targetUid);
  const night = asNumber(record?.night);
  return targetUid === null || night === null ? null : { targetUid, night };
}

export function parseNightAction(actorUid: string, value: unknown): NightAction | null {
  const record = asRecord(value);
  if (record === null) return null;

  return {
    actorUid,
    targetUid: asString(record.targetUid),
    pickedAtMs: asNumber(record.pickedAt),
    verdict: typeof record.verdict === "boolean" ? record.verdict : null,
  };
}

export function parseStepActions(value: unknown): NightAction[] {
  return Object.entries(asRecord(value) ?? {}).flatMap(([uid, entry]) => {
    const action = parseNightAction(uid, entry);
    return action === null ? [] : [action];
  });
}

export function parseNightActions(value: unknown): NightActions {
  const record = asRecord(value);
  return {
    mafia: parseStepActions(record?.mafia),
    doctor: parseStepActions(record?.doctor),
    detective: parseStepActions(record?.detective),
  };
}

export function parseHostNotes(value: unknown): HostNotes {
  const record = asRecord(value);
  return {
    lockedKillUid: asString(record?.lockedKillUid),
    lastSaves: parseEach(record?.lastSaves, parseLastSave),
  };
}

export function parseDeparted(value: unknown): Departed {
  return parseEach(value, asString);
}

export function parseReveals(value: unknown): Reveals {
  return parseEach(value, (entry) => asMember(entry, ROLES));
}

/** The `votes` node, where each voter holds `{ target }`. */
export function parseBallots(value: unknown): Ballots {
  return parseEach(value, (entry) => asString(asRecord(entry)?.target));
}

export function parseTally(value: unknown): Tally | null {
  const record = asRecord(value);
  const day = asNumber(record?.day);
  if (record === null || day === null) return null;

  return {
    day,
    condemnedUid: asString(record.condemnedUid),
    ballots: parseEach(record.ballots, asString),
  };
}

/** Oldest first. */
export function parseChat(value: unknown): ChatMessage[] {
  return Object.entries(asRecord(value) ?? {})
    .flatMap(([id, entry]) => {
      const record = asRecord(entry);
      const uid = asString(record?.uid);
      const name = asString(record?.name);
      const text = asString(record?.text);
      const ts = asNumber(record?.ts);
      const kind = asMember(record?.kind, CHAT_KINDS);
      return uid === null || name === null || text === null || ts === null || kind === null
        ? []
        : [{ id, uid, name, text, ts, kind }];
    })
    .sort((a, b) => a.ts - b.ts);
}

/** Newest first. */
export function parseAnnouncements(value: unknown): Announcement[] {
  return Object.entries(asRecord(value) ?? {})
    .flatMap(([id, entry]) => {
      const record = asRecord(entry);
      const text = asString(record?.text);
      const icon = asMember(record?.icon, ANNOUNCEMENT_ICONS);
      const ts = asNumber(record?.ts);
      return text === null || icon === null || ts === null ? [] : [{ id, text, icon, ts }];
    })
    .sort((a, b) => b.ts - a.ts);
}
