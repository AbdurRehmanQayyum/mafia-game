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

/** The writes that hand each player their secret. */
export function dealUpdates(deal: Deal): Record<string, unknown> {
  return Object.fromEntries(
    Array.from(deal, ([uid, { role, mafiaTeamUids }]) => [
      `private/${uid}`,
      { role, isMafia: role === "mafia", mafiaTeamUids: toTrueMap(mafiaTeamUids) },
    ]),
  );
}

/** Deals roles for Quick Assign, replacing any earlier deal. */
export async function writeDeal(
  code: string,
  deal: Deal,
  previousUids: readonly string[],
  round: number,
): Promise<void> {
  // The rules let a role be written or removed but never edited, so old ones go first.
  if (previousUids.length > 0) {
    await update(
      roomRef(code),
      Object.fromEntries(previousUids.map((uid) => [`private/${uid}`, null])),
    );
  }
  await update(roomRef(code), {
    ...dealUpdates(deal),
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
