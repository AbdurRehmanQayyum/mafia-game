import { ANNOUNCEMENT_ICONS } from "@/components/announcementIcons";
import { Panel } from "@/components/ui/Panel";
import { ANNOUNCEMENT_FEED_SIZE } from "@/game/constants";
import type { Announcement } from "@/game/types";

const TIME_FORMAT = new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" });

/** Newest on top and highlighted. */
export function AnnouncementFeed({
  announcements,
}: Readonly<{ announcements: readonly Announcement[] }>) {
  return (
    <Panel title="Announcements">
      {announcements.length === 0 ? (
        <p className="text-sm text-muted">Nothing yet.</p>
      ) : (
        <ol className="flex max-h-64 flex-col gap-2 overflow-y-auto max-md:max-h-none">
          {announcements.slice(0, ANNOUNCEMENT_FEED_SIZE).map(({ id, icon, text, ts }, index) => {
            const { Icon, color } = ANNOUNCEMENT_ICONS[icon];
            const isNewest = index === 0;
            return (
              <li
                key={id}
                className={`flex items-start gap-3 rounded-xl border p-3 ${
                  isNewest ? "border-white/25 bg-white/10" : "border-line text-muted"
                }`}
              >
                <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${color}`} />
                <p className={`min-w-0 flex-1 text-sm wrap-break-word ${isNewest ? "font-semibold" : ""}`}>
                  {text}
                </p>
                <time dateTime={new Date(ts).toISOString()} className="text-xs text-muted tabular-nums">
                  {TIME_FORMAT.format(ts)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
