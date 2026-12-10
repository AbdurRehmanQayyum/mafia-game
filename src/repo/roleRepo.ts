/**
 * Access to `private/$uid`. Database rules let only the owner read a node, so the host
 * writes roles and can never read them back. Nothing here may be logged.
 */
import { onValue, update, type Unsubscribe } from "firebase/database";
import type { PrivateInfo } from "@/game/types";
import { parsePrivateInfo } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

export type Deal = ReadonlyMap<string, PrivateInfo>;

export function toTrueMap(uids: Iterable<string>): Record<string, true> {
  return Object.fromEntries(Array.from(uids, (uid) => [uid, true]));
}

/** The writes that replace the previous deal's secrets with a new deal's. */
export function dealUpdates(deal: Deal, previousUids: readonly string[]): Record<string, unknown> {
  const updates: Record<string, unknown> = {};
  for (const uid of previousUids) {
    updates[`private/${uid}`] = null;
  }
  for (const [uid, { role, mafiaTeamUids }] of deal) {
    updates[`private/${uid}`] = {
      role,
      isMafia: role === "mafia",
      mafiaTeamUids: toTrueMap(mafiaTeamUids),
    };
  }
  return updates;
}

/** Atomically deals roles for Quick Assign. */
export function writeDeal(
  code: string,
  deal: Deal,
  previousUids: readonly string[],
  round: number,
): Promise<void> {
  return update(roomRef(code), {
    ...dealUpdates(deal, previousUids),
    "state/phase": "assigned",
    "state/round": round,
    "state/dealtUids": toTrueMap(deal.keys()),
  });
}

export function subscribeOwnRole(
  code: string,
  uid: string,
  onChange: (info: PrivateInfo | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    roomRef(code, `private/${uid}`),
    (snapshot) => onChange(parsePrivateInfo(snapshot.val())),
    onError,
  );
}
