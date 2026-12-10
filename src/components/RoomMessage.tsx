import Link from "next/link";
import type { ReactNode } from "react";
import { TopHatIcon } from "@/components/TopHatIcon";

type RoomMessageProps = Readonly<{ title: string; children: ReactNode }>;

export function RoomMessage({ title, children }: RoomMessageProps) {
  return (
    <section className="flex w-full flex-col items-center gap-4 rounded-2xl border border-line bg-panel p-6 text-center backdrop-blur-sm">
      <TopHatIcon className="size-12" />
      <h1 className="font-display text-2xl font-bold">{title}</h1>
      {children}
      <Link
        href="/"
        className="flex min-h-11 items-center text-sm font-semibold text-accent hover:underline"
      >
        Back to home
      </Link>
    </section>
  );
}
