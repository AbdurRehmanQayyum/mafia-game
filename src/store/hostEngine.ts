/**
 * Runs the game from the host's browser. What it reads stays in this closure: it is
 * never put in the store, so no screen can show it.
 */
import { announcements } from "@/game/announcements";
import { planNextMove, resolveVote, type EngineView, type Move } from "@/game/engine";
import type {
  Announcement,
  ChatMessage,
  Departed,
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
  readDepartedIsMafia,
  readPublicRoles,
  subscribeHostNotes,
  subscribeNightActions,
  writeMove,
  writeReveals,
  writeVerdict,
} from "@/repo/engineRepo";
import { subscribeConnectivity } from "@/repo/presenceRepo";
import { subscribeDeparted, subscribeReveals, subscribeTally } from "@/repo/recordRepo";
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
  let departed: Departed | null = null;
  /** For those who have left, whether they were Mafia. */
  const sides = new Map<string, boolean>();
  const offlineSince = new Map<string, number>();
  let isOnline = false;
  let isBusy = false;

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
    subscribeDeparted(
      code,
      (next) => {
        departed = next;
        for (const uid of sides.keys()) if (!(uid in next)) sides.delete(uid);
      },
      onError,
    ),
    subscribeConnectivity((connected) => {
      isOnline = connected;
      // Time the host spent away says nothing about how long anyone else was.
      if (!connected) offlineSince.clear();
    }),
  ];

  function noteAbsences(current: readonly Player[]) {
    for (const { uid, connected } of current) {
      if (connected) offlineSince.delete(uid);
      else if (!offlineSince.has(uid)) offlineSince.set(uid, serverNow());
    }
  }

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

  async function advance() {
    if (!meta || !state || !players || !actions || !notes) return;
    if (!reveals || tally === undefined || !lastWords || !announced || !departed) return;
    noteAbsences(players);

    const unread = Object.keys(departed).find((uid) => !sides.has(uid));
    if (unread !== undefined) {
      sides.set(unread, await readDepartedIsMafia(code, unread));
      return;
    }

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
      departedUids: Object.keys(departed),
      departedMafiaUids: Array.from(sides).flatMap(([uid, isMafia]) => (isMafia ? [uid] : [])),
      offlineSince: Object.fromEntries(offlineSince),
      roleCounts: meta.roleCounts,
      timers: meta.timers,
    };
    const move = planNextMove(view);
    if (move === null) return;

    await apply(move, view);
    onProblem(null);
  }

  // Moves are planned on a timer, never from inside a listener, so that every listener
  // has caught up with the previous write first.
  async function tick() {
    // A host who is offline would only be playing against their own cache.
    if (isBusy || !isOnline) return;
    isBusy = true;
    try {
      await advance();
    } catch (error) {
      onProblem(describeError(error));
    } finally {
      isBusy = false;
    }
  }

  const timer = setInterval(() => void tick(), TICK_MS);

  return () => {
    clearInterval(timer);
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}
