"use client";

import { motion } from "framer-motion";
import { Moon } from "lucide-react";

/** What everyone without a move sees. It must look the same whichever step is running. */
export function SleepScreen() {
  return (
    <section className="flex min-h-80 flex-col items-center justify-center gap-5 rounded-2xl border border-line bg-black/40 p-6 text-center">
      <motion.div
        animate={{ y: [0, -12, 0], rotate: [-8, 4, -8] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <Moon aria-hidden className="size-20 text-ink/80" />
      </motion.div>
      <h2 className="font-display text-2xl font-bold">Night — the town sleeps</h2>
      <p className="text-sm text-muted">Close your eyes and keep your screen to yourself.</p>
    </section>
  );
}
