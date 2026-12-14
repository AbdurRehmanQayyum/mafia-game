import type { ReactNode } from "react";

export function Panel({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-panel p-4 backdrop-blur-sm sm:p-5">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}
