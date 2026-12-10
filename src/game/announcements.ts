/** The only sentences the game ever says out loud. None may leak a secret. */
import { ROLE_DEFINITIONS } from "./roles";
import type { AnnouncementDraft, Role, Winner } from "./types";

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
  votingBegins: (): AnnouncementDraft => ({
    key: "voting",
    icon: "vote",
    text: "Discussion is over. Voting has begun.",
  }),
  votedOut: (name: string, votes: number, role: Role): AnnouncementDraft => ({
    key: "verdict",
    icon: "vote",
    text: `${name} was voted out with ${votes} ${votes === 1 ? "vote" : "votes"} — ${ROLE_DEFINITIONS[role].label}.`,
  }),
  noVerdict: (): AnnouncementDraft => ({
    key: "verdict",
    icon: "vote",
    text: "The town could not decide. Nobody was eliminated.",
  }),
  hasLeft: (uid: string, name: string): AnnouncementDraft => ({
    key: `left-${uid}`,
    icon: "info",
    text: `${name} has left the game.`,
  }),
  lastWords: (uid: string, name: string, message: string): AnnouncementDraft => ({
    key: `lastwords-${uid}`,
    icon: "info",
    text: `${name}'s last words: ${message}`,
  }),
  gameOver: (winner: Winner): AnnouncementDraft => ({
    key: "game-over",
    icon: "info",
    text:
      winner === "mafia"
        ? "The Mafia has taken over the town."
        : "The town has eliminated every Mafia.",
  }),
} as const;
