"use client";

import { useSyncExternalStore } from "react";
import { parseIdentity, readIdentity, type StoredIdentity } from "@/repo/identityRepo";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** The seat this browser last held, if any. */
export function useStoredIdentity(): StoredIdentity | null {
  return parseIdentity(useSyncExternalStore(subscribe, readIdentity, () => null));
}
