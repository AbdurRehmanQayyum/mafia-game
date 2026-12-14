/** Use cases that give this browser a seat in a room. */
import type { GameMode } from "@/game/types";
import { signIn } from "@/repo/authRepo";
import { saveIdentity } from "@/repo/identityRepo";
import * as rooms from "@/repo/roomRepo";

export { isFirebaseConfigured as isBackendConfigured } from "@/firebase";

export async function createRoom(
  input: Readonly<{ name: string; mode: GameMode }>,
): Promise<string> {
  const uid = await signIn();
  const code = await rooms.createRoom({ hostUid: uid, hostName: input.name, mode: input.mode });
  saveIdentity({ roomCode: code, uid, name: input.name });
  return code;
}

/** Returns false when no room has this code. */
export async function joinRoom(code: string, name: string): Promise<boolean> {
  const uid = await signIn();
  const joined = await rooms.joinRoom(code, uid, name);
  if (joined) saveIdentity({ roomCode: code, uid, name });
  return joined;
}
