/** Who a player may choose during their night step. */
import { livingParticipants } from "./participants";
import type { NightStep, Player, PrivateInfo, RoomState } from "./types";

export type TargetOption = Readonly<{
  player: Player;
  isTeammate: boolean;
  /** Why this player cannot be chosen, or null if they can. */
  blockedReason: string | null;
}>;

export function nightTargets(
  step: NightStep,
  selfUid: string,
  info: PrivateInfo,
  state: RoomState,
  players: readonly Player[],
): readonly TargetOption[] {
  return livingParticipants(players, state.dealtUids)
    .filter((player) => step === "doctor" || player.uid !== selfUid)
    .map((player) => {
      const isTeammate = step === "mafia" && info.mafiaTeamUids.includes(player.uid);
      const savedLastNight =
        step === "doctor" &&
        info.lastSave?.targetUid === player.uid &&
        info.lastSave.night === state.nightNumber - 1;

      let blockedReason: string | null = null;
      if (isTeammate) blockedReason = "Your team";
      else if (savedLastNight) blockedReason = "Saved last night";

      return { player, isTeammate, blockedReason };
    });
}
