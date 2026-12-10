import { onDisconnect, onValue, ref, serverTimestamp, update, type Unsubscribe } from "firebase/database";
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

/** The server stamps the time, so nobody can be declared gone early. */
const offline = () => ({ connected: false, disconnectedAt: serverTimestamp() });

export function trackPresence(code: string, uid: string): Presence {
  const seatRef = roomRef(code, `players/${uid}`);
  const disconnect = onDisconnect(seatRef);
  // A write can only be refused here if the seat was removed, which the
  // membership listener reports separately.
  const ignoreRefusal = () => undefined;
  let isOnline = false;

  function goOnline() {
    disconnect
      .update(offline())
      .then(() => update(seatRef, { connected: true }))
      .catch(ignoreRefusal);
  }

  const unsubscribers = [
    subscribeConnectivity((connected) => {
      isOnline = connected;
      if (connected) goOnline();
    }),
    // Closing a second tab marks the player offline while this one is still open.
    onValue(
      roomRef(code, `players/${uid}/connected`),
      (snapshot) => {
        if (isOnline && snapshot.val() === false) goOnline();
      },
      ignoreRefusal,
    ),
  ];

  return {
    stop: ({ markOffline }) => {
      for (const unsubscribe of unsubscribers) unsubscribe();
      disconnect.cancel().catch(ignoreRefusal);
      if (markOffline) update(seatRef, offline()).catch(ignoreRefusal);
    },
  };
}
