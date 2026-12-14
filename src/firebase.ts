import { getApp, getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectDatabaseEmulator, getDatabase, type Database } from "firebase/database";

const useEmulator = process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATOR === "true";

/** A `demo-` project id keeps the emulators fully offline. These are not credentials. */
const EMULATOR_OPTIONS: FirebaseOptions = {
  apiKey: "demo-api-key",
  projectId: "demo-mafia-night",
  databaseURL: "https://demo-mafia-night-default-rtdb.firebaseio.com",
};

// Next.js only inlines environment variables that are referenced by their full name.
const PROJECT_OPTIONS: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured =
  useEmulator ||
  Boolean(PROJECT_OPTIONS.apiKey && PROJECT_OPTIONS.databaseURL && PROJECT_OPTIONS.projectId);

type FirebaseServices = Readonly<{ auth: Auth; db: Database }>;

let services: FirebaseServices | null = null;

export function getFirebase(): FirebaseServices {
  if (services !== null) return services;
  if (!isFirebaseConfigured) throw new Error("Firebase is not configured.");

  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp(useEmulator ? EMULATOR_OPTIONS : PROJECT_OPTIONS);
  const auth = getAuth(app);
  const db = getDatabase(app);

  if (useEmulator) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectDatabaseEmulator(db, "127.0.0.1", 9000);
  }

  services = { auth, db };
  return services;
}
