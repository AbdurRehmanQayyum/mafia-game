/**
 * Access to `private/$uid`. Database rules let only the owner read a node, so the host
 * writes roles and can never read them back. Nothing here may be logged.
 */
import { onValue, update, type Unsubscribe } from "firebase/database";
import type { PrivateInfo } from "@/game/types";
import { parsePrivateInfo } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

function toTrueMap(uids: Iterable<string>): Record<string, true> {
  return Object.fromEntries(Array.from(uids, (uid) => [uid, true]));
}

/** Atomically replaces the previous deal with a new one. */
export function writeDeal(
  code: string,
  deal: ReadonlyMap<string, PrivateInfo>,
  previousUids: readonly string[],
  round: number,
): Promise<void> {
  const updates: Record<string, unknown> = {
    "state/phase": "assigned",
    "state/round": round,
    "state/dealtUids": toTrueMap(deal.keys()),
  };
  for (const uid of previousUids) {
    updates[`private/${uid}`] = null;
  }
  for (const [uid, { role, mafiaTeamUids }] of deal) {
    updates[`private/${uid}`] = { role, mafiaTeamUids: toTrueMap(mafiaTeamUids) };
  }
  return update(roomRef(code), updates);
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
