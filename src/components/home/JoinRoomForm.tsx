"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { PLAYER_NAME_MAX_LENGTH, ROOM_CODE_LENGTH } from "@/game/constants";
import { parsePlayerName } from "@/game/playerName";
import { parseRoomCode, sanitizeRoomCode } from "@/game/roomCode";

export type JoinRoomInput = Readonly<{ name: string; code: string }>;

type JoinRoomFormProps = Readonly<{
  name: string;
  onNameChange: (name: string) => void;
  initialCode: string;
  onSubmit: (input: JoinRoomInput) => void;
  isSubmitting: boolean;
  disabled: boolean;
}>;

export function JoinRoomForm({
  name,
  onNameChange,
  initialCode,
  onSubmit,
  isSubmitting,
  disabled,
}: JoinRoomFormProps) {
  const [code, setCode] = useState(initialCode);
  const [showErrors, setShowErrors] = useState(false);
  const parsedName = parsePlayerName(name);
  const parsedCode = parseRoomCode(code);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (parsedName === null || parsedCode === null) {
      setShowErrors(true);
      return;
    }
    onSubmit({ name: parsedName, code: parsedCode });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="Your name"
        name="name"
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        placeholder="e.g. Sara"
        autoComplete="nickname"
        error={showErrors && parsedName === null ? "Enter your name." : undefined}
      />
      <TextField
        label="Room code"
        name="code"
        value={code}
        onChange={(event) => setCode(sanitizeRoomCode(event.target.value))}
        placeholder="ABCD"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="text-center font-mono text-2xl tracking-[0.5em] uppercase"
        error={
          showErrors && parsedCode === null
            ? `Enter the ${ROOM_CODE_LENGTH}-character room code.`
            : undefined
        }
      />
      <Button type="submit" disabled={disabled || isSubmitting}>
        {isSubmitting ? "Joining…" : "Join room"}
      </Button>
    </form>
  );
}
