/** Win detection. */
import { livingParticipants } from "./participants";
import type { Player, Reveals, RoleCounts, Winner } from "./types";

type Standing = Readonly<{
  roleCounts: RoleCounts;
  players: readonly Player[];
  dealtUids: readonly string[];
  reveals: Reveals;
  /** Mafia who left the game. Their role is never published while it is running. */
  departedMafiaUids: readonly string[];
}>;

/** The Mafia cannot be killed at night: only being voted out, or leaving, thins them. */
export function countLivingMafia({
  roleCounts,
  dealtUids,
  reveals,
  departedMafiaUids,
}: Standing): number {
  const gone = dealtUids.filter(
    (uid) => reveals[uid] === "mafia" || departedMafiaUids.includes(uid),
  );
  return roleCounts.mafia - gone.length;
}

/** Town wins once no Mafia is left. The Mafia win once they can no longer be outvoted. */
export function findWinner(standing: Standing): Winner | null {
  const mafia = countLivingMafia(standing);
  if (mafia <= 0) return "town";
  const others = livingParticipants(standing.players, standing.dealtUids).length - mafia;
  return mafia >= others ? "mafia" : null;
}
