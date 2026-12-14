"use client";

import { useState } from "react";
import { describeError } from "@/store/errors";

/** Tracks the pending and error state of a user-initiated async action. */
export function useAsyncTask() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(task: () => Promise<unknown>) {
    setIsPending(true);
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setIsPending(false);
    }
  }

  return { isPending, error, run };
}
