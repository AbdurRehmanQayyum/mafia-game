import { onValue, type Unsubscribe } from "firebase/database";
import type { Announcement } from "@/game/types";
import { parseAnnouncements } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

/** The whole game's announcements: the feed shows the latest, the timeline all of them. */
export function subscribeAnnouncements(
  code: string,
  onChange: (announcements: Announcement[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    roomRef(code, "announcements"),
    (snapshot) => onChange(parseAnnouncements(snapshot.val())),
    onError,
  );
}
