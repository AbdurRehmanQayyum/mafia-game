"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { Phase } from "@/game/types";

type Theme = "calm" | "night" | "dawn" | "day";

const PHASE_THEMES: Readonly<Record<Phase, Theme>> = {
  lobby: "calm",
  assigned: "calm",
  night: "night",
  dawn: "dawn",
  discussion: "day",
  vote: "day",
  dusk: "dawn",
  ended: "calm",
};

/** Layered over the base night sky. Day and dawn cover it; night deepens it. */
const THEME_CLASSES: Readonly<Record<Theme, string>> = {
  calm: "",
  night: "bg-[radial-gradient(ellipse_at_center,transparent_15%,rgb(0_0_0/0.75)_90%),radial-gradient(ellipse_at_bottom,rgb(229_72_77/0.14),transparent_60%)]",
  dawn: "bg-[linear-gradient(to_bottom,#12122a_0%,#34203a_55%,#5c2e1c_100%)]",
  day: "bg-[radial-gradient(circle_at_85%_8%,rgb(245_198_107/0.3),transparent_35%),linear-gradient(to_bottom,#33261a,#17130f)]",
};

export function PhaseBackdrop({ phase }: Readonly<{ phase: Phase }>) {
  const theme = PHASE_THEMES[phase];

  return (
    <AnimatePresence>
      <motion.div
        key={theme}
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className={`pointer-events-none fixed inset-0 -z-10 ${THEME_CLASSES[theme]}`}
      />
    </AnimatePresence>
  );
}
