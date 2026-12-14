"use client";

import { Gavel, Shuffle, type LucideIcon } from "lucide-react";
import type { GameMode } from "@/game/types";

type ModeOption = Readonly<{
  value: GameMode;
  title: string;
  description: string;
  Icon: LucideIcon;
}>;

const MODE_OPTIONS: readonly ModeOption[] = [
  {
    value: "full",
    title: "Full Game",
    description: "The app moderates nights, votes and the winner.",
    Icon: Gavel,
  },
  {
    value: "quick",
    title: "Quick Assign",
    description: "Deals secret roles. You play out loud.",
    Icon: Shuffle,
  },
];

type ModePickerProps = Readonly<{
  value: GameMode;
  onChange: (mode: GameMode) => void;
}>;

export function ModePicker({ value, onChange }: ModePickerProps) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-muted">Game mode</legend>
      <div className="grid grid-cols-2 gap-2">
        {MODE_OPTIONS.map(({ value: mode, title, description, Icon }) => (
          <label
            key={mode}
            className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-line bg-black/20 p-3 transition hover:bg-white/5 has-checked:border-accent has-checked:bg-accent/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-detective"
          >
            <input
              type="radio"
              name="game-mode"
              value={mode}
              checked={value === mode}
              onChange={() => onChange(mode)}
              className="sr-only"
            />
            <Icon aria-hidden className="size-5 text-accent" />
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-xs leading-snug text-muted">{description}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
