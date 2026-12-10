/**
 * The host's reads and writes. The actions read here are keyed by player, so they must
 * stay inside the engine: never shown, never logged.
 */
import { get, onValue, set, update, type Unsubscribe } from "firebase/database";
import type { Move, NightOpening, VoteResolution } from "@/game/engine";
import type { AnnouncementDraft, HostNotes, NightActions, Reveals } from "@/game/types";
import { parseHostNotes, parseNightActions, parseReveals } from "@/repo/parsers";
import { dealUpdates, toTrueMap, type Deal } from "@/repo/roleRepo";
import { roomRef } from "@/repo/roomRef";

type ErrorHandler = (error: Error) => void;

/** Moves that are a plain write. The others have to read something first. */
export type WritableMove = Exclude<Move, { kind: "countVotes" | "revealRole" | "revealAll" }>;

type WriteContext = Readonly<{ nightNumber: number; now: number }>;

/** Everything one game leaves behind. */
const CLEARED_GAME = {
  "night/actions": null,
  "night/hostOnly": null,
  announcements: null,
  chat: null,
  votes: null,
  tally: null,
  reveals: null,
  farewells: null,
  departed: null,
};

export function subscribeNightActions(
  code: string,
  onChange: (actions: NightActions) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, "night/actions"),
    (snapshot) => onChange(parseNightActions(snapshot.val())),
    onError,
  );
}

export function subscribeHostNotes(
  code: string,
  onChange: (notes: HostNotes) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, "night/hostOnly"),
    (snapshot) => onChange(parseHostNotes(snapshot.val())),
    onError,
  );
}

/**
 * Reads roles for publishing. The rules refuse unless the player has just been voted out
 * or the game is over.
 */
export async function readPublicRoles(code: string, uids: readonly string[]): Promise<Reveals> {
  const entries = await Promise.all(
    uids.map(async (uid) => [uid, (await get(roomRef(code, `private/${uid}/role`))).val()]),
  );
  return parseReveals(Object.fromEntries(entries));
}

/**
 * Which side a player who has left was on, needed to know whether anyone has won. The
 * rules refuse for anyone still in the game.
 */
export async function readDepartedIsMafia(code: string, uid: string): Promise<boolean> {
  return (await get(roomRef(code, `private/${uid}/isMafia`))).val() === true;
}

/** Keyed by night, so writing the same move twice cannot duplicate a line. */
function announcementRecords(drafts: readonly AnnouncementDraft[], context: WriteContext) {
  return Object.fromEntries(
    drafts.map(({ key, icon, text }, index) => [
      `n${context.nightNumber}-${key}`,
      { icon, text, ts: context.now + index },
    ]),
  );
}

function announcementUpdates(drafts: readonly AnnouncementDraft[], context: WriteContext) {
  return Object.fromEntries(
    Object.entries(announcementRecords(drafts, context)).map(([id, record]) => [
      `announcements/${id}`,
      record,
    ]),
  );
}

function nightState(opening: NightOpening) {
  return {
    "state/phase": "night",
    "state/step": opening.step,
    "state/nightNumber": opening.nightNumber,
    "state/timerEndsAtMs": opening.endsAtMs,
  };
}

/** Removes a player from play and opens their last-words window. */
function eliminationUpdates(uid: string | null, lastWordsEndAtMs: number) {
  if (uid === null) return {};
  return { [`players/${uid}/alive`]: false, [`farewells/${uid}`]: lastWordsEndAtMs };
}

/** Deals roles and opens the first night in one atomic write. */
export function writeGameStart(
  code: string,
  game: Readonly<{
    deal: Deal;
    previousUids: readonly string[];
    round: number;
    opening: NightOpening;
    now: number;
  }>,
): Promise<void> {
  const { deal, previousUids, round, opening, now } = game;
  return update(roomRef(code), {
    ...CLEARED_GAME,
    ...dealUpdates(deal, previousUids),
    ...nightState(opening),
    ...Object.fromEntries(Array.from(deal.keys(), (uid) => [`players/${uid}/alive`, true])),
    "state/round": round,
    "state/dealtUids": toTrueMap(deal.keys()),
    "state/winner": null,
    announcements: announcementRecords(opening.announcements, {
      nightNumber: opening.nightNumber,
      now,
    }),
  });
}

/** Back to the lobby with everyone seated, spectators included. */
export function writeNewGame(
  code: string,
  playerUids: readonly string[],
  dealtUids: readonly string[],
): Promise<void> {
  return update(roomRef(code), {
    ...CLEARED_GAME,
    ...Object.fromEntries(dealtUids.map((uid) => [`private/${uid}`, null])),
    ...Object.fromEntries(
      playerUids.flatMap((uid) => [
        [`players/${uid}/alive`, true],
        [`players/${uid}/spectator`, false],
      ]),
    ),
    "state/phase": "lobby",
    "state/step": null,
    "state/nightNumber": 0,
    "state/timerEndsAtMs": null,
    "state/dealtUids": null,
    "state/winner": null,
  });
}

export function writeVerdict(
  code: string,
  resolution: VoteResolution,
  context: WriteContext,
): Promise<void> {
  const { tally, endsAtMs, lastWordsEndAtMs, announcements } = resolution;
  return update(roomRef(code), {
    ...announcementUpdates(announcements, context),
    ...eliminationUpdates(tally.condemnedUid, lastWordsEndAtMs),
    tally,
    "state/timerEndsAtMs": endsAtMs,
  });
}

export function writeReveals(
  code: string,
  reveals: Reveals,
  announcements: readonly AnnouncementDraft[],
  context: WriteContext,
): Promise<void> {
  return update(roomRef(code), {
    ...announcementUpdates(announcements, context),
    ...Object.fromEntries(Object.entries(reveals).map(([uid, role]) => [`reveals/${uid}`, role])),
  });
}

/** Ends the current countdown early or pushes it back. */
export function writeDeadline(code: string, endsAtMs: number): Promise<void> {
  return set(roomRef(code, "state/timerEndsAtMs"), endsAtMs);
}

/** Stops the game with no winner. The engine then turns every role face up. */
export function writeEndGame(code: string): Promise<void> {
  return update(roomRef(code, "state"), { phase: "ended", step: null, timerEndsAtMs: null });
}

/** Takes a player out of the room, keeping their name for the record of a game they were in. */
export function writeRemoval(
  code: string,
  removal: Readonly<{
    uid: string;
    name: string;
    recordDeparture: boolean;
    announcements: readonly AnnouncementDraft[];
  }>,
  context: WriteContext,
): Promise<void> {
  const { uid, name, recordDeparture, announcements } = removal;
  return update(roomRef(code), {
    ...announcementUpdates(announcements, context),
    ...(recordDeparture ? { [`departed/${uid}`]: name } : {}),
    [`players/${uid}`]: null,
  });
}

export function writeMove(code: string, move: WritableMove, context: WriteContext): Promise<void> {
  const room = roomRef(code);

  switch (move.kind) {
    case "nightFalls":
      return update(room, {
        ...nightState(move),
        ...announcementUpdates(move.announcements, {
          ...context,
          nightNumber: move.nightNumber,
        }),
        "night/actions": null,
      });

    case "nightStep":
      return update(room, {
        "state/step": move.step,
        "state/timerEndsAtMs": move.endsAtMs,
        "night/hostOnly/lockedKillUid": move.lockedKillUid,
      });

    case "dawn": {
      const updates: Record<string, unknown> = {
        ...announcementUpdates(move.announcements, context),
        ...eliminationUpdates(move.eliminatedUid, move.lastWordsEndAtMs),
        "state/phase": "dawn",
        "state/step": null,
        "state/timerEndsAtMs": move.endsAtMs,
        "night/hostOnly/lockedKillUid": null,
      };
      for (const [doctorUid, targetUid] of Object.entries(move.saves)) {
        const lastSave = { targetUid, night: context.nightNumber };
        updates[`night/hostOnly/lastSaves/${doctorUid}`] = lastSave;
        updates[`private/${doctorUid}/lastSave`] = lastSave;
      }
      return update(room, updates);
    }

    case "discussion":
    case "openVote":
      return update(room, {
        ...announcementUpdates(move.announcements, context),
        ...(move.kind === "openVote" ? { votes: null } : {}),
        "state/phase": move.kind === "openVote" ? "vote" : "discussion",
        "state/timerEndsAtMs": move.endsAtMs,
      });

    case "closeVote":
      return update(room, { "state/phase": "dusk", "state/timerEndsAtMs": move.endsAtMs });

    case "announce":
      return update(room, announcementUpdates(move.announcements, context));

    case "departed":
      return update(room, {
        ...announcementUpdates(move.announcements, context),
        [`players/${move.uid}/alive`]: false,
        [`departed/${move.uid}`]: move.name,
      });

    case "resume":
      return writeDeadline(code, move.endsAtMs);

    case "gameOver":
      return update(room, {
        ...announcementUpdates(move.announcements, context),
        "state/phase": "ended",
        "state/step": null,
        "state/timerEndsAtMs": null,
        "state/winner": move.winner,
      });
  }
}
