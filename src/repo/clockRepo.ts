import { onValue, ref, type Unsubscribe } from "firebase/database";
import { getFirebase } from "@/firebase";

/** How far this device's clock is from the server's, so every countdown agrees. */
export function subscribeServerOffset(onChange: (offsetMs: number) => void): Unsubscribe {
  return onValue(ref(getFirebase().db, ".info/serverTimeOffset"), (snapshot) => {
    const offset: unknown = snapshot.val();
    onChange(typeof offset === "number" ? offset : 0);
  });
}
