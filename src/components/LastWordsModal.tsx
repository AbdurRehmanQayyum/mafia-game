"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { StageTimer } from "@/components/StageTimer";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { CHAT_MAX_LENGTH } from "@/game/constants";
import { useSecondsLeft } from "@/store/clock";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

type ComposerProps = Readonly<{
  endsAtMs: number;
  totalSeconds: number;
  onSkip: () => void;
}>;

function Composer({ endsAtMs, totalSeconds, onSkip }: ComposerProps) {
  const sendLastWords = useRoomStore((store) => store.sendLastWords);
  const sending = useAsyncTask();
  const [draft, setDraft] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (dialog.current?.open === false) dialog.current.showModal();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sending.run(() => sendLastWords(draft));
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={onSkip}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border-2 border-accent bg-[#161a25] p-5 text-ink backdrop:bg-black/70"
    >
      <form onSubmit={submit} className="flex flex-col items-center gap-4">
        <h2 id={titleId} className="font-display text-xl font-bold">
          Your last words
        </h2>
        <p className="text-center text-sm text-muted">
          You have been eliminated. Everyone will read this.
        </p>
        <StageTimer endsAtMs={endsAtMs} totalSeconds={totalSeconds} />
        <input
          autoFocus
          aria-label="Your last words"
          value={draft}
          maxLength={CHAT_MAX_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-12 w-full rounded-xl border border-line bg-black/30 px-4 text-base"
        />
        <div className="grid w-full grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onSkip}>
            Skip
          </Button>
          <Button type="submit" disabled={sending.isPending || draft.trim() === ""}>
            Send
          </Button>
        </div>
        <ErrorText message={sending.error} />
      </form>
    </dialog>
  );
}

/** Opens for a player who has just been eliminated, until they speak, skip or run out of time. */
export function LastWordsModal({ room }: Readonly<{ room: JoinedRoom }>) {
  const endsAtMs = room.farewellEndsAtMs;
  const secondsLeft = useSecondsLeft(endsAtMs);
  const [skipped, setSkipped] = useState<number | null>(null);
  const hasSpoken = room.chat.some(
    (message) => message.kind === "lastwords" && message.uid === room.uid,
  );

  if (endsAtMs === null || !secondsLeft || hasSpoken || skipped === endsAtMs) return null;

  return (
    <Composer
      endsAtMs={endsAtMs}
      totalSeconds={room.meta.timers.lastWords}
      onSkip={() => setSkipped(endsAtMs)}
    />
  );
}
