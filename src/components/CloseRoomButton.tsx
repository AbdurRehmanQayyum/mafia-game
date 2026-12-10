"use client";

import { useState } from "react";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { useRoomStore } from "@/store/roomStore";

export function CloseRoomButton() {
  const closeRoom = useRoomStore((store) => store.closeRoom);
  const [isConfirming, setIsConfirming] = useState(false);
  const { isPending, error, run } = useAsyncTask();

  if (!isConfirming) {
    return (
      <Button variant="secondary" onClick={() => setIsConfirming(true)}>
        Close room
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">Close the room and remove everyone?</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setIsConfirming(false)}>
          Cancel
        </Button>
        <Button disabled={isPending} onClick={() => run(closeRoom)}>
          Yes, close it
        </Button>
      </div>
      <ErrorText message={error} />
    </div>
  );
}
