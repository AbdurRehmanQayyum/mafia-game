"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ANNOUNCEMENT_ICONS } from "@/components/announcementIcons";
import type { Announcement } from "@/game/types";

const VISIBLE_MS = 3_000;
/** Lines published together share a timestamp, give or take their order. */
const BATCH_WINDOW_MS = 50;

/** Briefly shows whatever was just announced, in the middle of the screen. */
export function AnnouncementToast({
  announcements,
}: Readonly<{ announcements: readonly Announcement[] }>) {
  const [latest] = announcements;
  const batchKey = latest === undefined ? null : `${latest.id}:${latest.ts}`;
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    if (batchKey === null) return;
    const id = setTimeout(() => setDismissed(batchKey), VISIBLE_MS);
    return () => clearTimeout(id);
  }, [batchKey]);

  const batch =
    latest === undefined || batchKey === dismissed
      ? []
      : announcements.filter((item) => latest.ts - item.ts < BATCH_WINDOW_MS).toReversed();

  return (
    // The feed already holds this text, so screen readers hear it once, from here.
    <div
      role="status"
      className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-4"
    >
      <AnimatePresence>
        {batch.length > 0 && (
          <motion.ul
            key={batchKey}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="absolute flex max-w-sm flex-col gap-3 rounded-2xl border border-white/20 bg-[#161a25]/95 p-5 shadow-2xl"
          >
            {batch.map(({ id, icon, text }) => {
              const { Icon, color } = ANNOUNCEMENT_ICONS[icon];
              return (
                <li key={id} className="flex items-center gap-3 font-semibold">
                  <Icon aria-hidden className={`size-6 shrink-0 ${color}`} />
                  <span className="min-w-0 wrap-break-word">{text}</span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
