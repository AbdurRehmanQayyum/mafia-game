import { signInAnonymously } from "firebase/auth";
import { getFirebase } from "@/firebase";

let pending: Promise<string> | null = null;

async function restoreOrCreateUser(): Promise<string> {
  const { auth } = getFirebase();
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  return user.uid;
}

/** Resolves to this browser's anonymous uid. Concurrent callers share one sign-in. */
export function signIn(): Promise<string> {
  pending ??= restoreOrCreateUser().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}
