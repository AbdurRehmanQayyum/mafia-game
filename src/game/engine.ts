/**
 * The night state machine. Pure: the host feeds it what it can see and applies the move
 * it returns. It never needs to know anyone's role.
 */
import { announcements } from "./announcements";
import type {
  Announcement,
  AnnouncementDraft,
  HostNotes,
  NightAction,
  NightActions,
  NightStep,
  PhaseTimers,
  Player,
  Role,
  RoleCounts,
  RoomState,
} from "./types";

export const NIGHT_STEPS: readonly NightStep[] = ["mafia", "doctor", "detective"];

/** How long a Doctor or Detective has to check in before their step is skipped. */
export const ACTOR_GRACE_MS = 5_000;
/** A choice must stand this long before it ends a step, so a mis-tap can be fixed. */
export const PICK_SETTLE_MS = 1_500;
/** Time for the Detective to read the verdict before the night moves on. */
export const VERDICT_LINGER_MS = 5_000;
export const DAWN_MS = 7_000;

export type EngineView = Readonly<{
  /** Server time. */
  now: number;
  state: RoomState;
  roleCounts: RoleCounts;
  timers: PhaseTimers;
  players: readonly Player[];
  mafiaAlive: number;
  actions: NightActions;
  notes: HostNotes;
}>;

export type NightResolution = Readonly<{
  eliminatedUid: string | null;
  /** Doctor uid to the player they protected tonight. */
  saves: Readonly<Record<string, string>>;
  announcements: readonly AnnouncementDraft[];
}>;

export type NightOpening = Readonly<{
  kind: "nightFalls";
  nightNumber: number;
  step: NightStep;
  endsAtMs: number;
  announcements: readonly AnnouncementDraft[];
}>;

export type Move =
  | NightOpening
  | Readonly<{
      kind: "nightStep";
      step: NightStep;
      endsAtMs: number;
      lockedKillUid: string | null;
    }>
  | (Readonly<{ kind: "dawn"; endsAtMs: number }> & NightResolution)
  | Readonly<{
      kind: "discussion";
      endsAtMs: number;
      announcements: readonly AnnouncementDraft[];
    }>;

/** The step this player is being asked to act in right now, if any. */
export function activeStepFor(
  state: RoomState,
  player: Player | undefined,
  role: Role | undefined,
): NightStep | null {
  if (state.phase !== "night" || state.step === null) return null;
  if (player === undefined || !player.alive || !state.dealtUids.includes(player.uid)) return null;
  return state.step === role ? state.step : null;
}

/**
 * The countdown a player may see. At night only the player acting gets one: anyone else
 * could tell which step is running by watching it restart.
 */
export function visibleDeadline(state: RoomState, activeStep: NightStep | null): number | null {
  if (state.phase === "night" && activeStep === null) return null;
  return state.timerEndsAtMs;
}

export function livingParticipants(
  players: readonly Player[],
  dealtUids: readonly string[],
): readonly Player[] {
  return players.filter((player) => player.alive && dealtUids.includes(player.uid));
}

/** What was announced about one night, oldest first. */
export function nightReport(
  feed: readonly Announcement[],
  nightNumber: number,
): readonly Announcement[] {
  return feed
    .filter(({ id, icon }) => id.startsWith(`n${nightNumber}-`) && icon !== "night" && icon !== "day")
    .toSorted((a, b) => a.ts - b.ts);
}

/** The next step after `current` whose role is part of this game. */
export function nextNightStep(current: NightStep, counts: RoleCounts): NightStep | null {
  return (
    NIGHT_STEPS.slice(NIGHT_STEPS.indexOf(current) + 1).find((step) => counts[step] > 0) ?? null
  );
}

/** The victim, only if every living Mafia has picked the same one. */
export function agreedTarget(picks: readonly NightAction[], mafiaAlive: number): string | null {
  const [first] = picks;
  if (first === undefined || first.targetUid === null || picks.length !== mafiaAlive) return null;
  return picks.every((pick) => pick.targetUid === first.targetUid) ? first.targetUid : null;
}

function hasSettled(action: NightAction, now: number, delayMs: number): boolean {
  return action.pickedAtMs !== null && now - action.pickedAtMs >= delayMs;
}

export function isStepOver(step: NightStep, view: EngineView): boolean {
  const endsAtMs = view.state.timerEndsAtMs;
  if (endsAtMs === null) return false;
  if (view.now >= endsAtMs) return true;

  const actions = view.actions[step];

  if (step === "mafia") {
    return (
      agreedTarget(actions, view.mafiaAlive) !== null &&
      actions.every((action) => hasSettled(action, view.now, PICK_SETTLE_MS))
    );
  }

  const startedAtMs = endsAtMs - view.timers[step] * 1000;
  if (view.now - startedAtMs < ACTOR_GRACE_MS) return false;
  // Nobody checked in: every holder of this role is eliminated or gone.
  if (actions.length === 0) return true;

  if (step === "doctor") {
    return actions.every((action) => hasSettled(action, view.now, PICK_SETTLE_MS));
  }
  return actions.every(
    (action) => action.verdict !== null && hasSettled(action, view.now, VERDICT_LINGER_MS),
  );
}

/** Decides what happened overnight, re-validating every action it relies on. */
export function resolveNight(view: EngineView, lockedKillUid: string | null): NightResolution {
  const living = new Map(
    livingParticipants(view.players, view.state.dealtUids).map((player) => [player.uid, player]),
  );
  const night = view.state.nightNumber;

  const saves: Record<string, string> = {};
  for (const { actorUid, targetUid } of view.actions.doctor) {
    if (targetUid === null || !living.has(actorUid) || !living.has(targetUid)) continue;
    const previous = view.notes.lastSaves[actorUid];
    if (previous?.targetUid === targetUid && previous.night === night - 1) continue;
    saves[actorUid] = targetUid;
  }

  const victim = lockedKillUid === null ? undefined : living.get(lockedKillUid);
  const wasSaved = victim !== undefined && Object.values(saves).includes(victim.uid);
  const eliminatedUid = victim !== undefined && !wasSaved ? victim.uid : null;

  let outcome: AnnouncementDraft;
  if (victim === undefined) outcome = announcements.quietNight();
  else if (wasSaved) outcome = announcements.doctorSaved();
  else outcome = announcements.eliminatedAtNight(victim.name);

  // A Detective who died tonight takes their finding with them.
  const findings = view.actions.detective
    .filter(({ actorUid }) => living.has(actorUid) && actorUid !== eliminatedUid)
    .flatMap(({ verdict }) => (verdict === null ? [] : [verdict]))
    .map((verdict, index) => announcements.investigation(verdict, index));

  return { eliminatedUid, saves, announcements: [outcome, ...findings] };
}

/** Every night opens with the Mafia, who are in every game. */
export function openNight(nightNumber: number, now: number, timers: PhaseTimers): NightOpening {
  return {
    kind: "nightFalls",
    nightNumber,
    step: "mafia",
    endsAtMs: now + timers.mafia * 1000,
    announcements: [announcements.nightFalls()],
  };
}

export function planNextMove(view: EngineView): Move | null {
  const { state, now, timers } = view;

  if (state.phase === "night") {
    const { step } = state;
    if (step === null || !isStepOver(step, view)) return null;

    const lockedKillUid =
      step === "mafia"
        ? agreedTarget(view.actions.mafia, view.mafiaAlive)
        : view.notes.lockedKillUid;
    const following = nextNightStep(step, view.roleCounts);

    if (following !== null) {
      return {
        kind: "nightStep",
        step: following,
        endsAtMs: now + timers[following] * 1000,
        lockedKillUid,
      };
    }
    return { kind: "dawn", endsAtMs: now + DAWN_MS, ...resolveNight(view, lockedKillUid) };
  }

  if (state.timerEndsAtMs === null || now < state.timerEndsAtMs) return null;

  if (state.phase === "dawn") {
    return {
      kind: "discussion",
      endsAtMs: now + timers.discussion * 1000,
      announcements: [announcements.townAwakens()],
    };
  }

  // Until voting exists, discussion leads straight back into night.
  if (state.phase === "discussion") return openNight(state.nightNumber + 1, now, timers);

  return null;
}
