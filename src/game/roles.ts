import { MAX_PLAYERS } from "./constants";
import type { Role } from "./types";

type RoleDefinition = Readonly<{
  label: string;
  description: string;
  minCount: number;
  maxCount: number;
  /** Etiquette reminder shown on the player's private card. */
  note: string | null;
}>;

export const ROLES: readonly Role[] = ["mafia", "doctor", "detective", "civilian"];

export const ROLE_DEFINITIONS: Readonly<Record<Role, RoleDefinition>> = {
  mafia: {
    label: "Mafia",
    description: "Each night, agree with your fellow Mafia on one victim.",
    minCount: 1,
    maxCount: MAX_PLAYERS,
    note: null,
  },
  doctor: {
    label: "Doctor",
    description:
      "Each night, protect one player, yourself included. Never the same one twice in a row.",
    minCount: 0,
    maxCount: 2,
    note: null,
  },
  detective: {
    label: "Detective",
    description: "Each night, accuse one player and learn whether you were right.",
    minCount: 0,
    maxCount: 2,
    note: "Share your suspicions as opinions — never reveal hard evidence.",
  },
  civilian: {
    label: "Civilian",
    description: "No night power. Talk, watch, and vote out the Mafia.",
    minCount: 0,
    maxCount: MAX_PLAYERS,
    note: null,
  },
};
