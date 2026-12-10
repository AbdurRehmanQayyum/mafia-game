/**
 * The host's reads and writes. The actions read here are keyed by player, so they must
 * stay inside the engine: never shown, never logged.
 */
import { onValue, update, type Unsubscribe } from "firebase/database";
import type { Move, NightOpening } from "@/game/engine";
import type { AnnouncementDraft, HostNotes, NightActions } from "@/game/types";
import { parseHostNotes, parseNightActions } from "@/repo/parsers";
import { dealUpdates, toTrueMap, type Deal } from "@/repo/roleRepo";
import { roomRef } from "@/repo/roomRef";

type ErrorHandler = (error: Error) => void;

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

/** Keyed by night, so writing the same move twice cannot duplicate a line. */
function announcementRecords(
  drafts: readonly AnnouncementDraft[],
  nightNumber: number,
  now: number,
) {
  return Object.fromEntries(
    drafts.map(({ key, icon, text }, index) => [
      `n${nightNumber}-${key}`,
      { icon, text, ts: now + index },
    ]),
  );
}

function announcementUpdates(
  drafts: readonly AnnouncementDraft[],
  nightNumber: number,
  now: number,
) {
  return Object.fromEntries(
    Object.entries(announcementRecords(drafts, nightNumber, now)).map(([id, record]) => [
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
    ...dealUpdates(deal, previousUids),
    ...nightState(opening),
    ...Object.fromEntries(Array.from(deal.keys(), (uid) => [`players/${uid}/alive`, true])),
    "state/round": round,
    "state/dealtUids": toTrueMap(deal.keys()),
    "night/actions": null,
    "night/hostOnly": null,
    announcements: announcementRecords(opening.announcements, opening.nightNumber, now),
  });
}

export function writeMove(
  code: string,
  move: Move,
  context: Readonly<{ nightNumber: number; now: number }>,
): Promise<void> {
  const { nightNumber, now } = context;
  const room = roomRef(code);

  switch (move.kind) {
    case "nightFalls":
      return update(room, {
        ...nightState(move),
        ...announcementUpdates(move.announcements, move.nightNumber, now),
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
        ...announcementUpdates(move.announcements, nightNumber, now),
        "state/phase": "dawn",
        "state/step": null,
        "state/timerEndsAtMs": move.endsAtMs,
        "night/hostOnly/lockedKillUid": null,
      };
      if (move.eliminatedUid !== null) {
        updates[`players/${move.eliminatedUid}/alive`] = false;
      }
      for (const [doctorUid, targetUid] of Object.entries(move.saves)) {
        const lastSave = { targetUid, night: nightNumber };
        updates[`night/hostOnly/lastSaves/${doctorUid}`] = lastSave;
        updates[`private/${doctorUid}/lastSave`] = lastSave;
      }
      return update(room, updates);
    }

    case "discussion":
      return update(room, {
        ...announcementUpdates(move.announcements, nightNumber, now),
        "state/phase": "discussion",
        "state/timerEndsAtMs": move.endsAtMs,
      });
  }
}
