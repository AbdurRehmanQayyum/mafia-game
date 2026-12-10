import { onDisconnect, onValue, ref, set, type Unsubscribe } from "firebase/database";
import { getFirebase } from "@/firebase";
import { roomRef } from "@/repo/roomRef";

export function subscribeConnectivity(onChange: (connected: boolean) => void): Unsubscribe {
  return onValue(ref(getFirebase().db, ".info/connected"), (snapshot) =>
    onChange(snapshot.val() === true),
  );
}

export type Presence = Readonly<{
  /** `markOffline` must be false when the seat no longer exists. */
  stop: (options: Readonly<{ markOffline: boolean }>) => void;
}>;

export function trackPresence(code: string, uid: string): Presence {
  const connectedRef = roomRef(code, `players/${uid}/connected`);
  const disconnect = onDisconnect(connectedRef);
  // A write can only be refused here if the seat was removed, which the
  // membership listener reports separately.
  const ignoreRefusal = () => undefined;

  const unsubscribe = subscribeConnectivity((connected) => {
    if (!connected) return;
    disconnect
      .set(false)
      .then(() => set(connectedRef, true))
      .catch(ignoreRefusal);
  });

  return {
    stop: ({ markOffline }) => {
      unsubscribe();
      disconnect.cancel().catch(ignoreRefusal);
      if (markOffline) set(connectedRef, false).catch(ignoreRefusal);
    },
  };
}
