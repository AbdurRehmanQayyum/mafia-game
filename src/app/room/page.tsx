"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { JoinGate } from "@/components/JoinGate";
import { RoomMessage } from "@/components/RoomMessage";
import { Skeleton } from "@/components/ui/Skeleton";
import { parseRoomCode } from "@/game/roomCode";
import { useRoomStore } from "@/store/roomStore";
import { isBackendConfigured } from "@/store/session";

function Centered({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      {children}
    </main>
  );
}

function Message({ title, body }: Readonly<{ title: string; body: string }>) {
  return (
    <Centered>
      <RoomMessage title={title}>
        <p className="text-muted">{body}</p>
      </RoomMessage>
    </Centered>
  );
}

const LOADING = (
  <Centered>
    <Skeleton className="h-64" />
  </Centered>
);

function RoomSession({ code }: Readonly<{ code: string }>) {
  const connect = useRoomStore((store) => store.connect);
  // Until `connect` runs for this code, the store may still describe another room.
  const status = useRoomStore((store) => (store.code === code ? store.status : "connecting"));
  const failure = useRoomStore((store) => store.failure);

  useEffect(() => connect(code), [connect, code]);

  switch (status) {
    case "connecting":
      return LOADING;
    case "needsJoin":
      return (
        <Centered>
          <JoinGate code={code} />
        </Centered>
      );
    case "joined":
      return <AppShell />;
    case "notFound":
      return <Message title="Room not found" body="Check the code or ask your host for a new link." />;
    case "closed":
      return <Message title="Room closed" body="The host closed this room." />;
    case "removed":
      return <Message title="You were removed" body="The host removed you from this room." />;
    case "failed":
      return <Message title="Couldn't connect" body={failure ?? "Please try again."} />;
  }
}

function RoomView() {
  const code = parseRoomCode(useSearchParams().get("room"));

  if (code === null) {
    return <Message title="Room not found" body="Check the code or ask your host for a new link." />;
  }
  if (!isBackendConfigured) {
    return (
      <Message
        title="Setup needed"
        body="Add your Firebase config to .env.local, then restart the app."
      />
    );
  }
  return <RoomSession key={code} code={code} />;
}

export default function RoomPage() {
  return (
    <Suspense fallback={LOADING}>
      <RoomView />
    </Suspense>
  );
}
