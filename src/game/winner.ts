/** Win detection, from public information only. */
import { livingParticipants } from "./participants";
import type { Player, Reveals, RoleCounts, Winner } from "./types";

/** The Mafia cannot be killed at night, so only a revealed vote-out thins their numbers. */
export function countLivingMafia(
  roleCounts: RoleCounts,
  players: readonly Player[],
  dealtUids: readonly string[],
  reveals: Reveals,
): number {
  const votedOut = players.filter(
    (player) => !player.alive && dealtUids.includes(player.uid) && reveals[player.uid] === "mafia",
  ).length;
  return roleCounts.mafia - votedOut;
}

/** Town wins once no Mafia is left. The Mafia win once they can no longer be outvoted. */
export function findWinner(
  roleCounts: RoleCounts,
  players: readonly Player[],
  dealtUids: readonly string[],
  reveals: Reveals,
): Winner | null {
  const mafia = countLivingMafia(roleCounts, players, dealtUids, reveals);
  if (mafia <= 0) return "town";
  const others = livingParticipants(players, dealtUids).length - mafia;
  return mafia >= others ? "mafia" : null;
}
