/**
 * The game's state machine. Pure: the host feeds it what it can see and applies the move
 * it returns. The only roles it ever sees are ones the whole table is about to learn.
 */
import { announcements } from "./announcements";
import { PLAYER_OFFLINE_LIMIT_MS } from "./constants";
import { livingParticipants } from "./participants";
import { nameOf } from "./playerName";
import type {
  Announcement,
  AnnouncementDraft,
  Ballots,
  ChatMessage,
  HostNotes,
  NightAction,
  NightActions,
  NightStep,
  PhaseTimers,
  Player,
  Reveals,
  Role,
  RoleCounts,
  RoomState,
  Tally,
  Winner,
} from "./types";
import { condemnedBy, validBallots, votesFor } from "./vote";
import { countLivingMafia, findWinner } from "./winner";

export const NIGHT_STEPS: readonly NightStep[] = ["mafia", "doctor", "detective"];

/** How long a Doctor or Detective has to check in before their step is skipped. */
export const ACTOR_GRACE_MS = 5_000;
/** A choice must stand this long before it ends a step, so a mis-tap can be fixed. */
export const PICK_SETTLE_MS = 1_500;
/** Time for the Detective to read the verdict before the night moves on. */
export const VERDICT_LINGER_MS = 5_000;
export const DAWN_MS = 7_000;
export const DUSK_MS = 10_000;
/** Time kept after the last-words window closes, so the message can be read. */
const AFTER_LAST_WORDS_MS = 3_000;
/** A deadline this far past means nobody was running the game: the host was away. */
const STALE_AFTER_MS = 30_000;
/** What players get back when the game resumes. */
export const RESUME_MS = 15_000;

export type EngineView = Readonly<{
  /** Server time. */
  now: number;
  state: RoomState;
  roleCounts: RoleCounts;
  timers: PhaseTimers;
  players: readonly Player[];
  actions: NightActions;
  notes: HostNotes;
  reveals: Reveals;
  tally: Tally | null;
  /** The last-words messages posted so far. */
  lastWords: readonly ChatMessage[];
  announcedIds: readonly string[];
  /** Players who have already left this game. */
  departedUids: readonly string[];
  departedMafiaUids: readonly string[];
  /** Player uid to when the host first saw them offline. */
  offlineSince: Readonly<Record<string, number>>;
}>;

export type NightResolution = Readonly<{
  eliminatedUid: string | null;
  /** Doctor uid to the player they protected tonight. */
  saves: Readonly<Record<string, string>>;
  announcements: readonly AnnouncementDraft[];
}>;

export type VoteResolution = Readonly<{
  tally: Tally;
  endsAtMs: number;
  /** Until when the condemned player may post their last words. */
  lastWordsEndAtMs: number;
  announcements: readonly AnnouncementDraft[];
}>;

export type NightOpening = Readonly<{
  kind: "nightFalls";
  nightNumber: number;
  step: NightStep;
  endsAtMs: number;
  announcements: readonly AnnouncementDraft[];
}>;

type TimedPhase = Readonly<{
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
  | (Readonly<{ kind: "dawn"; endsAtMs: number; lastWordsEndAtMs: number }> & NightResolution)
  | (Readonly<{ kind: "discussion" }> & TimedPhase)
  | (Readonly<{ kind: "openVote" }> & TimedPhase)
  | Readonly<{ kind: "closeVote"; endsAtMs: number }>
  /** The ballots are now readable: count them. */
  | Readonly<{ kind: "countVotes" }>
  /** The condemned player's role is now readable: announce it. */
  | Readonly<{ kind: "revealRole"; uid: string; name: string; votes: number }>
  | Readonly<{ kind: "announce"; announcements: readonly AnnouncementDraft[] }>
  | Readonly<{ kind: "gameOver"; winner: Winner; announcements: readonly AnnouncementDraft[] }>
  | Readonly<{ kind: "revealAll"; uids: readonly string[] }>
  /** A player has been offline too long: they are out, and their role stays hidden. */
  | Readonly<{
      kind: "departed";
      uid: string;
      name: string;
      announcements: readonly AnnouncementDraft[];
    }>
  | Readonly<{ kind: "resume"; endsAtMs: number }>;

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

/** How long dawn or dusk lasts: longer when someone has last words to give. */
export function aftermathMs(baseMs: number, someoneOut: boolean, timers: PhaseTimers): number {
  return someoneOut ? Math.max(baseMs, timers.lastWords * 1000 + AFTER_LAST_WORDS_MS) : baseMs;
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

function standingOf({ roleCounts, players, state, reveals, departedMafiaUids }: EngineView) {
  return { roleCounts, players, dealtUids: state.dealtUids, reveals, departedMafiaUids };
}

/** The actions that count in a step: those of players still in the game. */
function livingActions(step: NightStep, view: EngineView): readonly NightAction[] {
  const living = new Set(
    livingParticipants(view.players, view.state.dealtUids).map((player) => player.uid),
  );
  return view.actions[step].filter((action) => living.has(action.actorUid));
}

function agreedKill(view: EngineView): string | null {
  return agreedTarget(livingActions("mafia", view), countLivingMafia(standingOf(view)));
}

export function isStepOver(step: NightStep, view: EngineView): boolean {
  const endsAtMs = view.state.timerEndsAtMs;
  if (endsAtMs === null) return false;
  if (view.now >= endsAtMs) return true;

  const actions = livingActions(step, view);

  if (step === "mafia") {
    return (
      agreedKill(view) !== null &&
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

/** Counts a closed vote, ignoring any ballot that should not have been cast. */
export function resolveVote(view: EngineView, ballots: Ballots): VoteResolution {
  const living = new Set(
    livingParticipants(view.players, view.state.dealtUids).map((player) => player.uid),
  );
  const counted = validBallots(ballots, living);
  const condemnedUid = condemnedBy(counted);

  return {
    tally: { day: view.state.nightNumber, condemnedUid, ballots: counted },
    endsAtMs: view.now + aftermathMs(DUSK_MS, condemnedUid !== null, view.timers),
    lastWordsEndAtMs: view.now + view.timers.lastWords * 1000,
    // A condemned player's verdict waits until their role can be read.
    announcements: condemnedUid === null ? [announcements.noVerdict()] : [],
  };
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

function planNight(view: EngineView): Move | null {
  const { state, now, timers } = view;
  const { step } = state;
  if (step === null || !isStepOver(step, view)) return null;

  const lockedKillUid = step === "mafia" ? agreedKill(view) : view.notes.lockedKillUid;
  const following = nextNightStep(step, view.roleCounts);

  if (following !== null) {
    return {
      kind: "nightStep",
      step: following,
      endsAtMs: now + timers[following] * 1000,
      lockedKillUid,
    };
  }

  const resolution = resolveNight(view, lockedKillUid);
  return {
    kind: "dawn",
    endsAtMs: now + aftermathMs(DAWN_MS, resolution.eliminatedUid !== null, timers),
    lastWordsEndAtMs: now + timers.lastWords * 1000,
    ...resolution,
  };
}

function gameOverMove(view: EngineView): Move | null {
  const winner = findWinner(standingOf(view));
  if (winner === null) return null;
  return { kind: "gameOver", winner, announcements: [announcements.gameOver(winner)] };
}

/** Removes the first player who has been gone too long. The host runs the game, so never them. */
function departureMove(view: EngineView): Move | null {
  const gone = livingParticipants(view.players, view.state.dealtUids).find((player) => {
    // Both clocks must agree: the host's, so that its own absence is not held against
    // anyone, and the server's record, which is what the database rules check.
    const since = Math.max(
      view.offlineSince[player.uid] ?? Infinity,
      player.disconnectedAtMs ?? Infinity,
    );
    return !player.isHost && !player.connected && view.now - since >= PLAYER_OFFLINE_LIMIT_MS;
  });
  if (gone === undefined) return null;
  const { uid, name } = gone;
  return { kind: "departed", uid, name, announcements: [announcements.hasLeft(uid, name)] };
}

export function planNextMove(view: EngineView): Move | null {
  const { state, now, timers, tally } = view;
  if (state.phase === "lobby" || state.phase === "assigned") return null;

  const unheard = view.lastWords.find(
    ({ uid }) => !view.announcedIds.some((id) => id.endsWith(`-lastwords-${uid}`)),
  );
  if (unheard !== undefined) {
    const { uid, name, text } = unheard;
    return { kind: "announce", announcements: [announcements.lastWords(uid, name, text)] };
  }

  if (state.phase === "ended") {
    const hidden = state.dealtUids.filter((uid) => view.reveals[uid] === undefined);
    return hidden.length > 0 ? { kind: "revealAll", uids: hidden } : null;
  }

  const departure = departureMove(view);
  if (departure !== null) return departure;

  // Someone leaving can decide the game at any moment. Dawn and dusk check on their own
  // once their timers end, after any last words.
  if (view.departedUids.length > 0 && state.phase !== "dawn" && state.phase !== "dusk") {
    const over = gameOverMove(view);
    if (over !== null) return over;
  }

  if (state.timerEndsAtMs !== null && now - state.timerEndsAtMs > STALE_AFTER_MS) {
    return { kind: "resume", endsAtMs: now + RESUME_MS };
  }

  if (state.phase === "night") return planNight(view);

  if (state.phase === "dusk") {
    if (tally?.day !== state.nightNumber) return { kind: "countVotes" };
    const uid = tally.condemnedUid;
    if (uid !== null && view.reveals[uid] === undefined) {
      const name = nameOf(view.players, uid);
      return { kind: "revealRole", uid, name, votes: votesFor(tally.ballots, uid) };
    }
  }

  if (state.timerEndsAtMs === null || now < state.timerEndsAtMs) return null;

  switch (state.phase) {
    case "dawn":
      return (
        gameOverMove(view) ?? {
          kind: "discussion",
          endsAtMs: now + timers.discussion * 1000,
          announcements: [announcements.townAwakens()],
        }
      );
    case "discussion":
      return {
        kind: "openVote",
        endsAtMs: now + timers.voting * 1000,
        announcements: [announcements.votingBegins()],
      };
    case "vote":
      return { kind: "closeVote", endsAtMs: now + DUSK_MS };
    case "dusk":
      return gameOverMove(view) ?? openNight(state.nightNumber + 1, now, timers);
  }
}
