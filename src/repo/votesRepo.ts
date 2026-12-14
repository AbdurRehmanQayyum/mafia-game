/** Ballots stay private to their voter until the vote closes. */
import { get, onValue, set, type Unsubscribe } from "firebase/database";
import type { Ballots } from "@/game/types";
import { parseBallots } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

export function castVote(code: string, uid: string, choice: string): Promise<void> {
  return set(roomRef(code, `votes/${uid}`), { target: choice });
}

export function subscribeOwnVote(
  code: string,
  uid: string,
  onChange: (choice: string | null) => void,
): Unsubscribe {
  return onValue(
    roomRef(code, `votes/${uid}/target`),
    (snapshot) => {
      const choice: unknown = snapshot.val();
      onChange(typeof choice === "string" ? choice : null);
    },
    () => onChange(null),
  );
}

/** Only possible once voting has closed. */
export async function readBallots(code: string): Promise<Ballots> {
  return parseBallots((await get(roomRef(code, "votes"))).val());
}
