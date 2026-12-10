"use client";

import { useState, type FormEvent } from "react";
import { ModePicker } from "@/components/home/ModePicker";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PLAYER_NAME_MAX_LENGTH } from "@/game/constants";
import { parsePlayerName } from "@/game/playerName";
import type { GameMode } from "@/game/types";

export type CreateRoomInput = Readonly<{ name: string; mode: GameMode }>;

type CreateRoomFormProps = Readonly<{
  name: string;
  onNameChange: (name: string) => void;
  onSubmit: (input: CreateRoomInput) => void;
  isSubmitting: boolean;
  disabled: boolean;
}>;

export function CreateRoomForm({
  name,
  onNameChange,
  onSubmit,
  isSubmitting,
  disabled,
}: CreateRoomFormProps) {
  const [mode, setMode] = useState<GameMode>("full");
  const [showErrors, setShowErrors] = useState(false);
  const parsedName = parsePlayerName(name);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (parsedName === null) {
      setShowErrors(true);
      return;
    }
    onSubmit({ name: parsedName, mode });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="Your name"
        name="name"
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        placeholder="e.g. Ahmed"
        autoComplete="nickname"
        error={showErrors && parsedName === null ? "Enter your name." : undefined}
      />
      <ModePicker value={mode} onChange={setMode} />
      <Button type="submit" disabled={disabled || isSubmitting}>
        {isSubmitting ? "Creating…" : "Create room"}
      </Button>
    </form>
  );
}
