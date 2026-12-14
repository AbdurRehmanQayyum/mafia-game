"use client";

import { Suspense } from "react";
import { HomePanel } from "@/components/home/HomePanel";
import { ROLE_STYLES } from "@/components/roleStyles";
import { TopHatIcon } from "@/components/TopHatIcon";
import { Skeleton } from "@/components/ui/Skeleton";
import { ROLE_DEFINITIONS, ROLES } from "@/game/roles";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <TopHatIcon className="size-16" />
        <h1 className="font-display text-4xl font-bold tracking-wide sm:text-5xl">Mafia Night</h1>
        <p className="text-muted">Secret roles on every phone. Trust no one.</p>
        <ul aria-label="Roles" className="flex flex-wrap justify-center gap-2">
          {ROLES.map((role) => (
            <li
              key={role}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${ROLE_STYLES[role].border} ${ROLE_STYLES[role].text}`}
            >
              {ROLE_DEFINITIONS[role].label}
            </li>
          ))}
        </ul>
      </header>

      <Suspense fallback={<Skeleton className="h-96" />}>
        <HomePanel />
      </Suspense>
    </main>
  );
}
