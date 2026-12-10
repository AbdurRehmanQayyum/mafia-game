"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { ROLE_STYLES } from "@/components/roleStyles";
import { Button } from "@/components/ui/Button";
import { ROLE_DEFINITIONS } from "@/game/roles";
import type { PrivateInfo } from "@/game/types";

type RolePeekProps = Readonly<{ info: PrivateInfo; teammateNames: readonly string[] }>;

/** A reminder of your own role during the game, hidden until you ask. */
export function RolePeek({ info, teammateNames }: RolePeekProps) {
  const [isShown, setIsShown] = useState(false);
  const { label, description, note } = ROLE_DEFINITIONS[info.role];
  const { Icon, text, border } = ROLE_STYLES[info.role];
  const ToggleIcon = isShown ? EyeOff : Eye;

  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" aria-expanded={isShown} onClick={() => setIsShown(!isShown)}>
        <ToggleIcon aria-hidden className="size-4" />
        {isShown ? "Hide my role" : "Show my role"}
      </Button>
      {/* Rendered only while shown, so a hidden role is not in the page at all. */}
      {isShown && (
        <div className={`flex flex-col gap-2 rounded-2xl border-2 bg-[#161a25] p-4 ${border}`}>
          <p className={`flex items-center gap-2 font-display text-xl font-bold ${text}`}>
            <Icon aria-hidden className="size-6" />
            {label}
          </p>
          <p className="text-sm">{description}</p>
          {teammateNames.length > 0 && (
            <p className="text-sm">
              Your fellow Mafia: <strong className="text-mafia">{teammateNames.join(", ")}</strong>
            </p>
          )}
          {note !== null && <p className="text-sm text-detective italic">{note}</p>}
        </div>
      )}
    </div>
  );
}
