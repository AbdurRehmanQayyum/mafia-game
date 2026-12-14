"use client";

import { useEffect } from "react";

/**
 * Stops the screen from dimming and locking while `isWanted`. The browser drops the lock
 * whenever the page is hidden, so it is requested again each time the page comes back.
 */
export function useWakeLock(isWanted: boolean): void {
  useEffect(() => {
    if (!isWanted || !("wakeLock" in navigator)) return;

    let lock: WakeLockSentinel | null = null;
    let isRequesting = false;
    let isDone = false;

    async function acquire() {
      const isHeld = lock !== null && !lock.released;
      if (isHeld || isRequesting || document.visibilityState !== "visible") return;
      isRequesting = true;
      try {
        lock = await navigator.wakeLock.request("screen");
        // The need may have passed while the browser was deciding.
        if (isDone) await lock.release();
      } catch {
        // Refused, on a low battery for instance. The game works without it.
      } finally {
        isRequesting = false;
      }
    }

    const reacquire = () => void acquire();
    reacquire();
    document.addEventListener("visibilitychange", reacquire);
    return () => {
      isDone = true;
      document.removeEventListener("visibilitychange", reacquire);
      void lock?.release();
    };
  }, [isWanted]);
}
