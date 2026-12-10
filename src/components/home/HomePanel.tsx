"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { CreateRoomForm, type CreateRoomInput } from "@/components/home/CreateRoomForm";
import { JoinRoomForm, type JoinRoomInput } from "@/components/home/JoinRoomForm";
import { ErrorText } from "@/components/ui/ErrorText";
import { parseRoomCode } from "@/game/roomCode";
import { UserFacingError } from "@/store/errors";
import { useStoredIdentity } from "@/store/identity";
import { createRoom, isBackendConfigured, joinRoom } from "@/store/session";

type HomeTab = "create" | "join";

const TABS: readonly Readonly<{ value: HomeTab; label: string }>[] = [
  { value: "create", label: "Create room" },
  { value: "join", label: "Join room" },
];

export function HomePanel() {
  const router = useRouter();
  const invitedCode = parseRoomCode(useSearchParams().get("room"));
  const identity = useStoredIdentity();
  const [tab, setTab] = useState<HomeTab>(invitedCode === null ? "create" : "join");
  const [name, setName] = useState(identity?.name ?? "");
  const { isPending, error, run } = useAsyncTask();

  function enterRoom(code: string) {
    router.push(`/room?room=${code}`);
  }

  function handleCreate(input: CreateRoomInput) {
    void run(async () => enterRoom(await createRoom(input)));
  }

  function handleJoin({ code, name: playerName }: JoinRoomInput) {
    void run(async () => {
      if (!(await joinRoom(code, playerName))) {
        throw new UserFacingError(`There is no room with the code ${code}.`);
      }
      enterRoom(code);
    });
  }

  return (
    <section className="rounded-2xl border border-line bg-panel p-4 backdrop-blur-sm sm:p-6">
      {identity !== null && invitedCode === null && (
        <Link
          href={`/room?room=${identity.roomCode}`}
          className="mb-4 flex min-h-12 items-center justify-center rounded-xl border border-doctor/40 px-4 text-center text-sm font-semibold text-doctor hover:bg-doctor/10"
        >
          Rejoin room {identity.roomCode} as {identity.name}
        </Link>
      )}
      {!isBackendConfigured && (
        <p role="status" className="mb-4 text-sm text-detective">
          Multiplayer isn&apos;t set up yet. Add your Firebase config to .env.local.
        </p>
      )}

      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className="min-h-11 rounded-lg text-sm font-semibold text-muted transition hover:text-ink aria-pressed:bg-white/10 aria-pressed:text-ink"
          >
            {label}
          </button>
        ))}
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col gap-3"
      >
        {tab === "create" ? (
          <CreateRoomForm
            name={name}
            onNameChange={setName}
            onSubmit={handleCreate}
            isSubmitting={isPending}
            disabled={!isBackendConfigured}
          />
        ) : (
          <JoinRoomForm
            name={name}
            onNameChange={setName}
            initialCode={invitedCode ?? ""}
            onSubmit={handleJoin}
            isSubmitting={isPending}
            disabled={!isBackendConfigured}
          />
        )}
        <ErrorText message={error} />
      </motion.div>
    </section>
  );
}
