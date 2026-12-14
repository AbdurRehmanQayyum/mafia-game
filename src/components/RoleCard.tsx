"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { ROLE_STYLES } from "@/components/roleStyles";
import { TopHatIcon } from "@/components/TopHatIcon";
import { ROLE_DEFINITIONS } from "@/game/roles";
import type { PrivateInfo } from "@/game/types";

type RoleCardProps = Readonly<{
  info: PrivateInfo;
  teammateNames: readonly string[];
}>;

const FACE_CLASSES =
  "absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl border-2 bg-[#161a25] p-6 shadow-2xl backface-hidden";

/** The player's own role, face down until tapped. */
export function RoleCard({ info, teammateNames }: RoleCardProps) {
  const [revealed, setRevealed] = useState(false);
  const { label, description, note } = ROLE_DEFINITIONS[info.role];
  const { Icon, text, border } = ROLE_STYLES[info.role];

  return (
    <button
      type="button"
      onClick={() => setRevealed((value) => !value)}
      aria-label={revealed ? undefined : "Reveal your role"}
      className="h-104 w-full max-w-72 rounded-3xl text-center perspective-distant"
    >
      <motion.span
        className="relative block size-full transform-3d"
        initial={false}
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={{ duration: 0.5 }}
      >
        <span className={`${FACE_CLASSES} border-accent/40`}>
          <TopHatIcon className="size-24" />
          <span className="font-display text-2xl font-bold">Your role</span>
          <span className="text-sm text-muted">Tap to reveal. Keep your screen to yourself.</span>
        </span>
        <span className={`${FACE_CLASSES} ${border} rotate-y-180`}>
          {/* Rendered only while revealed, so a face-down card holds no role text. */}
          {revealed && (
            <>
              <Icon aria-hidden className={`size-14 ${text}`} />
              <span className={`font-display text-3xl font-bold ${text}`}>{label}</span>
              <span className="text-sm leading-relaxed">{description}</span>
              {teammateNames.length > 0 && (
                <span className="text-sm">
                  Your fellow Mafia:{" "}
                  <strong className="text-mafia">{teammateNames.join(", ")}</strong>
                </span>
              )}
              {note !== null && <span className="text-sm text-detective italic">{note}</span>}
              <span className="text-xs text-muted">Tap to hide</span>
            </>
          )}
        </span>
      </motion.span>
    </button>
  );
}
