import { get, onValue, remove, serverTimestamp, set, update, type Unsubscribe } from "firebase/database";
import { DEFAULT_ROLE_COUNTS, DEFAULT_TIMERS } from "@/game/constants";
import { generateRoomCode } from "@/game/roomCode";
import { isGameInProgress } from "@/game/setup";
import type { GameMode, PhaseTimers, Player, RoleCounts, RoomMeta, RoomState } from "@/game/types";
import { parseMeta, parsePlayer, parsePlayers, parseState } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

const CREATE_ATTEMPTS = 5;

type ErrorHandler = (error: Error) => void;

function newPlayerRecord(
  name: string,
  flags: Readonly<{ isHost: boolean; spectator: boolean; alive?: boolean }>,
) {
  return { name, avatarSeed: name, alive: true, connected: true, ...flags };
}

export async function fetchMeta(code: string): Promise<RoomMeta | null> {
  return parseMeta((await get(roomRef(code, "meta"))).val());
}

async function fetchState(code: string): Promise<RoomState | null> {
  return parseState((await get(roomRef(code, "state"))).val());
}

/** Reading your own node is always allowed, so this doubles as a membership check. */
export async function fetchPlayer(code: string, uid: string): Promise<Player | null> {
  return parsePlayer(uid, (await get(roomRef(code, `players/${uid}`))).val());
}

export async function createRoom(
  input: Readonly<{ hostUid: string; hostName: string; mode: GameMode }>,
): Promise<string> {
  for (let attempt = 0; attempt < CREATE_ATTEMPTS; attempt++) {
    const code = generateRoomCode();
    if ((await fetchMeta(code)) !== null) continue;

    await update(roomRef(code), {
      meta: {
        mode: input.mode,
        hostUid: input.hostUid,
        createdAt: serverTimestamp(),
        hostPlays: true,
        roleCounts: DEFAULT_ROLE_COUNTS,
        timers: DEFAULT_TIMERS,
      },
      state: { phase: "lobby", round: 0, nightNumber: 0 },
      [`players/${input.hostUid}`]: newPlayerRecord(input.hostName, {
        isHost: true,
        spectator: false,
      }),
    });
    return code;
  }
  throw new Error("No free room code found.");
}

/** Joins a room, or resumes the existing seat. Returns false when the room does not exist. */
export async function joinRoom(code: string, uid: string, name: string): Promise<boolean> {
  const [meta, state] = await Promise.all([fetchMeta(code), fetchState(code)]);
  if (meta === null || state === null) return false;

  const existing = await fetchPlayer(code, uid);
  if (existing === null) {
    // Someone who left or was removed comes back as out of the game, not back into it.
    const hasLeft = (await get(roomRef(code, `departed/${uid}`))).exists();
    await set(
      roomRef(code, `players/${uid}`),
      newPlayerRecord(name, {
        isHost: uid === meta.hostUid,
        spectator: isGameInProgress(meta.mode, state.phase),
        alive: !hasLeft,
      }),
    );
  } else if (state.phase === "lobby") {
    await update(roomRef(code, `players/${uid}`), { name, avatarSeed: name });
  }
  return true;
}

export function subscribeMeta(
  code: string,
  onChange: (meta: RoomMeta | null) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(roomRef(code, "meta"), (snapshot) => onChange(parseMeta(snapshot.val())), onError);
}

export function subscribeState(
  code: string,
  onChange: (state: RoomState | null) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, "state"),
    (snapshot) => onChange(parseState(snapshot.val())),
    onError,
  );
}

export function subscribePlayers(
  code: string,
  onChange: (players: Player[]) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, "players"),
    (snapshot) => onChange(parsePlayers(snapshot.val())),
    onError,
  );
}

export function subscribeOwnPlayer(
  code: string,
  uid: string,
  onChange: (player: Player | null) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, `players/${uid}`),
    (snapshot) => onChange(parsePlayer(uid, snapshot.val())),
    onError,
  );
}

export function updateRoleCounts(code: string, counts: RoleCounts): Promise<void> {
  return set(roomRef(code, "meta/roleCounts"), counts);
}

export function updateTimers(code: string, timers: PhaseTimers): Promise<void> {
  return set(roomRef(code, "meta/timers"), timers);
}

export function updateHostPlays(code: string, hostPlays: boolean): Promise<void> {
  return set(roomRef(code, "meta/hostPlays"), hostPlays);
}

export function deleteRoom(code: string): Promise<void> {
  return remove(roomRef(code));
}
