"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { chatBlockedReason } from "@/game/chat";
import { CHAT_MAX_LENGTH } from "@/game/constants";
import type { JoinedRoom } from "@/store/roomStore";
import { useRoomStore } from "@/store/roomStore";

/** Messages are rendered as plain text: no markup, no links. */
export function ChatPanel({ room }: Readonly<{ room: JoinedRoom }>) {
  const sendMessage = useRoomStore((store) => store.sendMessage);
  const sending = useAsyncTask();
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLOListElement>(null);
  const latestId = room.chat.at(-1)?.id;

  const self = room.players.find((player) => player.uid === room.uid);
  const blockedReason = chatBlockedReason(room.roomState, self);

  useEffect(() => {
    if (log.current !== null) log.current.scrollTop = log.current.scrollHeight;
  }, [latestId]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft;
    void sending.run(async () => {
      await sendMessage(message);
      setDraft((current) => (current === message ? "" : current));
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ol ref={log} aria-label="Chat messages" className="flex h-64 flex-col gap-2 overflow-y-auto max-md:h-[45dvh]">
        {room.chat.length === 0 && <li className="text-sm text-muted">No messages yet.</li>}
        {room.chat.map(({ id, name, text, kind }) => (
          <li
            key={id}
            className={`text-sm wrap-break-word ${
              kind === "lastwords" ? "rounded-xl border border-accent bg-accent/15 p-2" : ""
            }`}
          >
            {kind === "lastwords" && (
              <span className="block text-xs font-bold tracking-wide uppercase">Last words</span>
            )}
            <strong className="mr-1.5">{name}</strong>
            {text}
          </li>
        ))}
      </ol>

      <form onSubmit={submit} className="flex gap-2">
        <input
          aria-label="Message"
          value={draft}
          maxLength={CHAT_MAX_LENGTH}
          disabled={blockedReason !== null}
          placeholder={blockedReason === null ? "Say something…" : "Chat is closed"}
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-black/30 px-4 text-base text-ink placeholder:text-muted/60 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Button
          type="submit"
          aria-label="Send message"
          disabled={blockedReason !== null || sending.isPending || draft.trim() === ""}
          className="w-12! shrink-0 px-0!"
        >
          <SendHorizontal aria-hidden className="size-5" />
        </Button>
      </form>
      {blockedReason !== null && <p className="text-sm text-muted">{blockedReason}</p>}
      <ErrorText message={sending.error} />
    </div>
  );
}
