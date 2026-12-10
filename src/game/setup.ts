import { MAX_PLAYERS, MAX_TIMER_SECONDS, MIN_PLAYERS, MIN_TIMER_SECONDS } from "./constants";
import { ROLE_DEFINITIONS, ROLES } from "./roles";
import type { GameMode, Phase, PhaseTimers, Player, Role, RoleCounts, TimerKey } from "./types";

export type SetupReview = Readonly<{
  errors: readonly string[];
  warnings: readonly string[];
}>;

/** While a Full Game is running, newcomers can only watch. */
export function isGameInProgress(mode: GameMode, phase: Phase): boolean {
  return mode === "full" && phase !== "lobby" && phase !== "ended";
}

export function selectParticipants(
  players: readonly Player[],
  hostPlays: boolean,
): readonly Player[] {
  return players.filter((player) => !player.spectator && (hostPlays || !player.isHost));
}

export function countRoles(counts: RoleCounts): number {
  return ROLES.reduce((total, role) => total + counts[role], 0);
}

export function adjustRoleCount(counts: RoleCounts, role: Role, delta: number): RoleCounts {
  const { minCount, maxCount } = ROLE_DEFINITIONS[role];
  return { ...counts, [role]: Math.min(maxCount, Math.max(minCount, counts[role] + delta)) };
}

export function adjustTimer(timers: PhaseTimers, key: TimerKey, delta: number): PhaseTimers {
  const seconds = Math.min(MAX_TIMER_SECONDS, Math.max(MIN_TIMER_SECONDS, timers[key] + delta));
  return { ...timers, [key]: seconds };
}

/** Gives every seat not taken by a special role to the Civilians. */
export function fillCivilians(counts: RoleCounts, playerCount: number): RoleCounts {
  const specialRoles = countRoles(counts) - counts.civilian;
  return adjustRoleCount({ ...counts, civilian: 0 }, "civilian", playerCount - specialRoles);
}

export function reviewSetup(
  mode: GameMode,
  counts: RoleCounts,
  playerCount: number,
): SetupReview {
  const errors: string[] = [];
  const warnings: string[] = [];
  const minPlayers = MIN_PLAYERS[mode];
  const total = countRoles(counts);

  if (playerCount < minPlayers) {
    errors.push(`Need at least ${minPlayers} players to start (${playerCount} so far).`);
  }
  if (playerCount > MAX_PLAYERS) {
    errors.push(`At most ${MAX_PLAYERS} players can be dealt in.`);
  }
  if (counts.mafia < 1) {
    errors.push("At least one Mafia is required.");
  }
  if (total !== playerCount) {
    errors.push(`Roles add up to ${total}, but ${playerCount} are playing.`);
  }

  if (playerCount >= minPlayers) {
    if (mode === "full" && counts.mafia * 2 >= playerCount) {
      errors.push("With this many Mafia the game would be over before it starts.");
    } else if (counts.mafia > Math.floor(playerCount / 3)) {
      warnings.push("More than a third of the players are Mafia.");
    }
  }

  return { errors, warnings };
}
