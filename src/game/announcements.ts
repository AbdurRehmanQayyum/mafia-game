/** The only sentences the game ever says out loud. None may leak a secret. */
import type { AnnouncementDraft } from "./types";

export const announcements = {
  nightFalls: (): AnnouncementDraft => ({
    key: "night-falls",
    icon: "night",
    text: "Night falls on the town. Close your eyes.",
  }),
  eliminatedAtNight: (name: string): AnnouncementDraft => ({
    key: "outcome",
    icon: "kill",
    text: `${name} was eliminated during the night.`,
  }),
  doctorSaved: (): AnnouncementDraft => ({
    key: "outcome",
    icon: "save",
    text: "The Doctor saved a life.",
  }),
  quietNight: (): AnnouncementDraft => ({
    key: "outcome",
    icon: "info",
    text: "No one was eliminated during the night.",
  }),
  investigation: (correct: boolean, index: number): AnnouncementDraft => ({
    key: `detective-${index}`,
    icon: "detective",
    text: `The Detective's investigation was ${correct ? "CORRECT" : "WRONG"}.`,
  }),
  townAwakens: (): AnnouncementDraft => ({
    key: "town-awakens",
    icon: "day",
    text: "The town awakens. Discuss and find the Mafia.",
  }),
} as const;
