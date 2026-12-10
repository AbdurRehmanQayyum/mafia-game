/**
 * Keeps this player's side of the night running: listens to what their role may see,
 * checks in when night falls, and finishes a Detective's verdict.
 */
import { NIGHT_STEPS } from "@/game/engine";
import type {
  NightAction,
  NightStep,
  Player,
  PrivateInfo,
  RoomMeta,
  RoomState,
} from "@/game/types";
import { checkIn, submitVerdict, subscribeOwnAction, subscribeTeamPicks } from "@/repo/nightRepo";

export type NightDutyInput = Readonly<{
  meta: RoomMeta | null;
  roomState: RoomState | null;
  players: readonly Player[];
  ownRole: PrivateInfo | null;
  ownAction: NightAction | null;
}>;

type NightDutyOutput = Readonly<{
  ownAction?: NightAction | null;
  teamPicks?: readonly NightAction[];
}>;

export function createNightDuty(
  code: string,
  uid: string,
  publish: (patch: NightDutyOutput) => void,
) {
  let watching = "";
  let unsubscribers: Array<() => void> = [];
  let checkedIn = "";
  let judged = "";

  function stop() {
    for (const unsubscribe of unsubscribers) unsubscribe();
    unsubscribers = [];
  }

  function watch(key: string, step: NightStep | undefined) {
    if (key === watching) return;
    stop();
    watching = key;
    publish({ ownAction: null, teamPicks: [] });
    if (key === "" || step === undefined) return;

    unsubscribers = [
      subscribeOwnAction(code, step, uid, (ownAction) => publish({ ownAction })),
      ...(step === "mafia"
        ? [subscribeTeamPicks(code, (teamPicks) => publish({ teamPicks }))]
        : []),
    ];
  }

  function sync({ meta, roomState, players, ownRole, ownAction }: NightDutyInput) {
    const step = NIGHT_STEPS.find((candidate) => candidate === ownRole?.role);
    const isAlive = players.some((player) => player.uid === uid && player.alive);
    const hasNightWork = meta?.mode === "full" && roomState !== null && step !== undefined && isAlive;
    const key = hasNightWork ? `${roomState.round}:${step}` : "";
    watch(key, step);
    if (!hasNightWork || roomState.phase !== "night") return;

    const tonight = `${key}:${roomState.nightNumber}`;
    if (checkedIn !== tonight) {
      checkedIn = tonight;
      void checkIn(code, step, uid).catch(() => (checkedIn = ""));
    }

    const suspect = step === "detective" ? ownAction?.targetUid : null;
    if (suspect && ownAction?.verdict === null && judged !== `${tonight}:${suspect}`) {
      judged = `${tonight}:${suspect}`;
      void submitVerdict(code, uid, suspect).catch(() => (judged = ""));
    }
  }

  return { sync, stop };
}
