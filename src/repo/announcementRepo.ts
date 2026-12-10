import { limitToLast, onValue, orderByChild, query, type Unsubscribe } from "firebase/database";
import { ANNOUNCEMENT_FEED_SIZE } from "@/game/constants";
import type { Announcement } from "@/game/types";
import { parseAnnouncements } from "@/repo/parsers";
import { roomRef } from "@/repo/roomRef";

export function subscribeAnnouncements(
  code: string,
  onChange: (announcements: Announcement[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(roomRef(code, "announcements"), orderByChild("ts"), limitToLast(ANNOUNCEMENT_FEED_SIZE)),
    (snapshot) => onChange(parseAnnouncements(snapshot.val())),
    onError,
  );
}
