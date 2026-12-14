"use client";

import { WifiOff } from "lucide-react";
import { useRoomStore } from "@/store/roomStore";

export function OfflineToast() {
  const isOffline = useRoomStore((store) => store.isOffline);
  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-20 max-md:bottom-24 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-xl border border-detective/40 bg-[#1b1710] px-4 py-3 text-sm font-medium"
    >
      <WifiOff aria-hidden className="size-4 text-detective" />
      You&apos;re offline. Reconnecting…
    </div>
  );
}
