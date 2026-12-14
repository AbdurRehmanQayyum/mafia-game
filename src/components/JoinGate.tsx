"use client";

import { useState, type FormEvent } from "react";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { RoomMessage } from "@/components/RoomMessage";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { TextField } from "@/components/ui/TextField";
import { PLAYER_NAME_MAX_LENGTH } from "@/game/constants";
import { parsePlayerName } from "@/game/playerName";
import { useStoredIdentity } from "@/store/identity";
import { useRoomStore } from "@/store/roomStore";

/** Asks for a name when someone opens a share link without a seat. */
export function JoinGate({ code }: Readonly<{ code: string }>) {
  const join = useRoomStore((store) => store.join);
  const storedName = useStoredIdentity()?.name ?? "";
  const [name, setName] = useState(storedName);
  const [showErrors, setShowErrors] = useState(false);
  const { isPending, error, run } = useAsyncTask();
  const parsedName = parsePlayerName(name);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (parsedName === null) {
      setShowErrors(true);
      return;
    }
    void run(() => join(parsedName));
  }

  return (
    <RoomMessage title={`Join room ${code}`}>
      <form noValidate onSubmit={handleSubmit} className="flex w-full flex-col gap-4 text-left">
        <TextField
          label="Your name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={PLAYER_NAME_MAX_LENGTH}
          autoComplete="nickname"
          error={showErrors && parsedName === null ? "Enter your name." : undefined}
        />
        <Button type="submit" disabled={isPending}>
          {isPending ? "Joining…" : "Join room"}
        </Button>
        <ErrorText message={error} />
      </form>
    </RoomMessage>
  );
}
