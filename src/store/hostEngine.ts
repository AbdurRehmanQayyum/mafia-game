/**
 * Runs the game from the host's browser. What it reads stays in this closure: it is
 * never put in the store, so no screen can show it.
 */
import { announcements } from "@/game/announcements";
import { planNextMove, resolveVote, type EngineView, type Move } from "@/game/engine";
import type {
  Announcement,
  ChatMessage,
  HostNotes,
  NightActions,
  Player,
  Reveals,
  RoomMeta,
  RoomState,
  Tally,
} from "@/game/types";
import { subscribeAnnouncements } from "@/repo/announcementRepo";
import { subscribeLastWords } from "@/repo/chatRepo";
import {
  readPublicRoles,
  subscribeHostNotes,
  subscribeNightActions,
  writeMove,
  writeReveals,
  writeVerdict,
} from "@/repo/engineRepo";
import { subscribeReveals, subscribeTally } from "@/repo/recordRepo";
import { subscribeMeta, subscribePlayers, subscribeState } from "@/repo/roomRepo";
import { readBallots } from "@/repo/votesRepo";
import { serverNow } from "@/store/clock";
import { describeError } from "@/store/errors";

const TICK_MS = 500;

export function runHostEngine(code: string, onProblem: (problem: string | null) => void) {
  let meta: RoomMeta | null = null;
  let state: RoomState | null = null;
  let players: readonly Player[] | null = null;
  let actions: NightActions | null = null;
  let notes: HostNotes | null = null;
  let reveals: Reveals | null = null;
  /** Undefined until loaded; null when there has been no vote. */
  let tally: Tally | null | undefined;
  let lastWords: readonly ChatMessage[] | null = null;
  let announced: readonly Announcement[] | null = null;
  let isWriting = false;

  const onError = (error: Error) => onProblem(describeError(error));
  const unsubscribers = [
    subscribeMeta(code, (next) => (meta = next), onError),
    subscribeState(code, (next) => (state = next), onError),
    subscribePlayers(code, (next) => (players = next), onError),
    subscribeNightActions(code, (next) => (actions = next), onError),
    subscribeHostNotes(code, (next) => (notes = next), onError),
    subscribeReveals(code, (next) => (reveals = next), onError),
    subscribeTally(code, (next) => (tally = next), onError),
    subscribeLastWords(code, (next) => (lastWords = next), onError),
    subscribeAnnouncements(code, (next) => (announced = next), onError),
  ];

  async function apply(move: Move, view: EngineView) {
    const context = { nightNumber: view.state.nightNumber, now: view.now };

    switch (move.kind) {
      case "countVotes":
        return writeVerdict(code, resolveVote(view, await readBallots(code)), context);

      case "revealRole": {
        const revealed = await readPublicRoles(code, [move.uid]);
        const role = revealed[move.uid];
        if (role === undefined) return;
        const line = announcements.votedOut(move.name, move.votes, role);
        return writeReveals(code, revealed, [line], context);
      }

      case "revealAll":
        return writeReveals(code, await readPublicRoles(code, move.uids), [], context);

      default:
        return writeMove(code, move, context);
    }
  }

  // Moves are planned on a timer, never from inside a listener, so that every listener
  // has caught up with the previous write first.
  async function tick() {
    if (isWriting) return;
    if (!meta || !state || !players || !actions || !notes) return;
    if (!reveals || tally === undefined || !lastWords || !announced) return;

    const view: EngineView = {
      now: serverNow(),
      state,
      players,
      actions,
      notes,
      reveals,
      tally,
      lastWords,
      announcedIds: announced.map(({ id }) => id),
      roleCounts: meta.roleCounts,
      timers: meta.timers,
    };
    const move = planNextMove(view);
    if (move === null) return;

    isWriting = true;
    try {
      await apply(move, view);
      onProblem(null);
    } catch (error) {
      onProblem(describeError(error));
    } finally {
      isWriting = false;
    }
  }

  const timer = setInterval(() => void tick(), TICK_MS);

  return () => {
    clearInterval(timer);
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}
