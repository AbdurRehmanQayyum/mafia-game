/** Narrows untrusted database values into domain types. */
import { DEFAULT_ROLE_COUNTS, DEFAULT_TIMERS } from "@/game/constants";
import { ROLES } from "@/game/roles";
import type {
  GameMode,
  NightStep,
  Phase,
  Player,
  PrivateInfo,
  RoomMeta,
  RoomState,
} from "@/game/types";

type UnknownRecord = Readonly<Record<string, unknown>>;

const GAME_MODES: readonly GameMode[] = ["quick", "full"];
const NIGHT_STEPS: readonly NightStep[] = ["mafia", "doctor", "detective"];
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

  return { role, mafiaTeamUids: keysOf(record.mafiaTeamUids) };
}
