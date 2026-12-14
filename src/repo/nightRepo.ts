/** A player's side of the night. Database rules decide what each role may see and do. */
import { get, onValue, serverTimestamp, update, type Unsubscribe } from "firebase/database";
import type { NightAction, NightStep } from "@/game/types";
import { parseNightAction, parseStepActions } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

const actionPath = (step: NightStep, uid: string) => `night/actions/${step}/${uid}`;

/** Tells the engine a holder of this role is here, so it should wait for them. */
export function checkIn(code: string, step: NightStep, uid: string): Promise<void> {
  return update(roomRef(code, actionPath(step, uid)), { readyAt: serverTimestamp() });
}

export function pickTarget(
  code: string,
  step: NightStep,
  uid: string,
  targetUid: string,
): Promise<void> {
  return update(roomRef(code, actionPath(step, uid)), {
    readyAt: serverTimestamp(),
    targetUid,
    pickedAt: serverTimestamp(),
  });
}

/**
 * Reads whether the committed suspect is Mafia, which the rules allow for that one player
 * only, and records the answer. The rules reject any answer but the true one.
 */
export async function submitVerdict(code: string, uid: string, targetUid: string): Promise<void> {
  const isMafia = (await get(roomRef(code, `private/${targetUid}/isMafia`))).val() === true;
  await update(roomRef(code, actionPath("detective", uid)), { verdict: isMafia });
}

export function subscribeOwnAction(
  code: string,
  step: NightStep,
  uid: string,
  onChange: (action: NightAction | null) => void,
): Unsubscribe {
  return onValue(
    roomRef(code, actionPath(step, uid)),
    (snapshot) => onChange(parseNightAction(uid, snapshot.val())),
    // Access ends with the role or the life; there is nothing to show after that.
    () => onChange(null),
  );
}

/** Every Mafia's current pick. Only living Mafia may subscribe. */
export function subscribeTeamPicks(
  code: string,
  onChange: (picks: NightAction[]) => void,
): Unsubscribe {
  return onValue(
    roomRef(code, "night/actions/mafia"),
    (snapshot) => onChange(parseStepActions(snapshot.val())),
    () => onChange([]),
  );
}
