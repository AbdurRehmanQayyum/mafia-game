/** Remembers the seat in this browser so a refresh or a closed tab can rejoin. */
export type StoredIdentity = Readonly<{ roomCode: string; uid: string; name: string }>;

const STORAGE_KEY = "mafia-night:identity";

/** Returns the raw stored string, which is referentially stable between reads. */
export function readIdentity(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function parseIdentity(raw: string | null): StoredIdentity | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { roomCode, uid, name } = value as Record<string, unknown>;
    return typeof roomCode === "string" && typeof uid === "string" && typeof name === "string"
      ? { roomCode, uid, name }
      : null;
  } catch {
    return null;
  }
}

export function saveIdentity(identity: StoredIdentity): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Storage can be unavailable (private browsing). Auto-rejoin is then skipped.
  }
}

export function clearIdentity(roomCode: string): void {
  if (parseIdentity(readIdentity())?.roomCode !== roomCode) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}
