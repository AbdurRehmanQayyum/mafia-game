/** The public record of a game: counted votes, revealed roles, last-words windows. */
import { onValue, type Unsubscribe } from "firebase/database";
import type { Reveals, Tally } from "@/game/types";
import { parseReveals, parseTally } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

type ErrorHandler = (error: Error) => void;

export function subscribeTally(
  code: string,
  onChange: (tally: Tally | null) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, "tally"),
    (snapshot) => onChange(parseTally(snapshot.val())),
    onError,
  );
}

export function subscribeReveals(
  code: string,
  onChange: (reveals: Reveals) => void,
  onError: ErrorHandler,
): Unsubscribe {
  return onValue(
    roomRef(code, "reveals"),
    (snapshot) => onChange(parseReveals(snapshot.val())),
    onError,
  );
}

/** When this player's chance to post last words closes, if they have been given one. */
export function subscribeFarewell(
  code: string,
  uid: string,
  onChange: (endsAtMs: number | null) => void,
): Unsubscribe {
  return onValue(
    roomRef(code, `farewells/${uid}`),
    (snapshot) => {
      const endsAtMs: unknown = snapshot.val();
      onChange(typeof endsAtMs === "number" ? endsAtMs : null);
    },
    () => onChange(null),
  );
}
