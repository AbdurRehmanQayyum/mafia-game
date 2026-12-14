import type { Announcement } from "./types";

export type TimelineDay = Readonly<{ number: number; entries: readonly Announcement[] }>;

/** Said every round, so they tell the story nothing. */
const ROUTINE_KEYS: readonly string[] = ["night-falls", "town-awakens", "voting"];

/** The line that said how a day's vote went, once there is one. */
export function verdictOf(
  announcements: readonly Announcement[],
  day: number,
): Announcement | undefined {
  return announcements.find(({ id }) => id === `n${day}-verdict`);
}

/** The game's events grouped by day, in the order they happened. */
export function buildTimeline(announcements: readonly Announcement[]): readonly TimelineDay[] {
  const days = new Map<number, Announcement[]>();
  for (const announcement of announcements.toSorted((a, b) => a.ts - b.ts)) {
    const [, day, key] = /^n(\d+)-(.+)$/.exec(announcement.id) ?? [];
    if (day === undefined || key === undefined || ROUTINE_KEYS.includes(key)) continue;
    days.set(Number(day), [...(days.get(Number(day)) ?? []), announcement]);
  }
  return Array.from(days, ([number, entries]) => ({ number, entries }));
}
