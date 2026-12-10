import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { dealRoles } from "@/game/assign";
import { openNight } from "@/game/engine";
import { reviewSetup, selectParticipants } from "@/game/setup";
import type {
  Announcement,
  NightAction,
  PhaseTimers,
  Player,
  PrivateInfo,
  RoleCounts,
  RoomMeta,
  RoomState,
} from "@/game/types";
import { subscribeAnnouncements } from "@/repo/announcementRepo";
import { signIn } from "@/repo/authRepo";
import { subscribeServerOffset } from "@/repo/clockRepo";
import { writeGameStart } from "@/repo/engineRepo";
import { clearIdentity } from "@/repo/identityRepo";
import * as night from "@/repo/nightRepo";
import { subscribeConnectivity, trackPresence, type Presence } from "@/repo/presenceRepo";
import { subscribeOwnRole, writeDeal } from "@/repo/roleRepo";
import * as rooms from "@/repo/roomRepo";
import { serverNow, setServerOffset } from "@/store/clock";
import { describeError, UserFacingError } from "@/store/errors";
import { runHostEngine } from "@/store/hostEngine";
import { createNightDuty } from "@/store/nightDuty";
import { joinRoom } from "@/store/session";

export type RoomStatus =
  | "connecting"
  | "needsJoin"
  | "joined"
  | "notFound"
  | "closed"
  | "removed"
  | "failed";

type RoomData = Readonly<{
  code: string | null;
  status: RoomStatus;
  failure: string | null;
  uid: string | null;
  meta: RoomMeta | null;
  roomState: RoomState | null;
  players: readonly Player[];
  /** This player's own secret. The store never holds anyone else's. */
  ownRole: PrivateInfo | null;
  /** What this player has done tonight. */
  ownAction: NightAction | null;
  /** The Mafia's live picks. Always empty for everyone else. */
  teamPicks: readonly NightAction[];
  /** Newest first. */
  announcements: readonly Announcement[];
  /** Why the game is stuck, shown to the host. */
  engineProblem: string | null;
  isOffline: boolean;
}>;

type RoomActions = Readonly<{
  /** Opens a room and returns the function that leaves it. */
  connect: (code: string) => () => void;
  join: (name: string) => Promise<void>;
  setRoleCounts: (counts: RoleCounts) => Promise<void>;
  setTimers: (timers: PhaseTimers) => Promise<void>;
  setHostPlays: (hostPlays: boolean) => Promise<void>;
  /** Quick Assign: hands out roles and nothing more. */
  deal: () => Promise<void>;
  /** Full Game: hands out roles and starts the first night. */
  startGame: () => Promise<void>;
  /** Chooses a target for the night step now running. */
  pickTarget: (targetUid: string) => Promise<void>;
  closeRoom: () => Promise<void>;
}>;

const INITIAL_DATA: RoomData = {
  code: null,
  status: "connecting",
  failure: null,
  uid: null,
  meta: null,
  roomState: null,
  players: [],
  ownRole: null,
  ownAction: null,
  teamPicks: [],
  announcements: [],
  engineProblem: null,
  isOffline: false,
};

const NO_SECRETS = { ownRole: null, ownAction: null, teamPicks: [] } as const;

type Session = {
  readonly code: string;
  disposed: boolean;
  readonly unsubscribers: Array<() => void>;
  presence: Presence | null;
};

let activeSession: Session | null = null;

export const useRoomStore = create<RoomData & RoomActions>()((set, get, store) => {
  function dispose(session: Session, options: Readonly<{ markOffline: boolean }>) {
    if (session.disposed) return;
    session.disposed = true;
    for (const unsubscribe of session.unsubscribers) unsubscribe();
    session.presence?.stop(options);
  }

  /** Ends a session whose room or seat no longer exists. */
  function finish(session: Session, status: "notFound" | "closed" | "removed") {
    if (session.disposed) return;
    dispose(session, { markOffline: false });
    clearIdentity(session.code);
    set({ status, ...NO_SECRETS });
  }

  function fail(session: Session, error: unknown) {
    if (session.disposed) return;
    dispose(session, { markOffline: false });
    set({ status: "failed", failure: describeError(error), ...NO_SECRETS });
  }

  async function handleSeatLost(session: Session) {
    try {
      const meta = await rooms.fetchMeta(session.code);
      finish(session, meta === null ? "closed" : "removed");
    } catch (error) {
      fail(session, error);
    }
  }

  function subscribe(session: Session, uid: string) {
    const { code } = session;
    const onError = (error: Error) => fail(session, error);
    // Listeners can fire synchronously from cache and end the session mid-setup.
    const keep = (unsubscribe: () => void) => {
      if (session.disposed) unsubscribe();
      else session.unsubscribers.push(unsubscribe);
    };
    let hasConnected = false;
    let isRunningEngine = false;

    const duty = createNightDuty(code, uid, (patch) => {
      if (!session.disposed) set(patch);
    });
    keep(store.subscribe((current) => duty.sync(current)));
    keep(duty.stop);
    keep(subscribeServerOffset(setServerOffset));

    keep(
      rooms.subscribeMeta(
        code,
        (meta) => {
          if (meta === null) {
            finish(session, "closed");
            return;
          }
          set({ meta });
          if (!isRunningEngine && meta.mode === "full" && meta.hostUid === uid) {
            isRunningEngine = true;
            keep(runHostEngine(code, (engineProblem) => set({ engineProblem })));
          }
        },
        onError,
      ),
    );
    keep(
      rooms.subscribeState(
        code,
        (roomState) => {
          if (roomState !== null) set({ roomState });
        },
        onError,
      ),
    );
    keep(
      rooms.subscribePlayers(
        code,
        (players) => set({ players }),
        // Losing the seat revokes this list; the own-seat listener reports why.
        () => undefined,
      ),
    );
    keep(
      rooms.subscribeOwnPlayer(
        code,
        uid,
        (player) => {
          if (player === null) void handleSeatLost(session);
        },
        onError,
      ),
    );
    keep(subscribeOwnRole(code, uid, (ownRole) => set({ ownRole }), onError));
    keep(
      subscribeAnnouncements(
        code,
        (announcements) => set({ announcements }),
        () => undefined,
      ),
    );
    keep(
      subscribeConnectivity((connected) => {
        hasConnected ||= connected;
        set({ isOffline: hasConnected && !connected });
      }),
    );

    if (session.disposed) return;
    session.presence = trackPresence(code, uid);
    set({ status: "joined", uid });
  }

  async function open(session: Session) {
    try {
      const uid = await signIn();
      if (session.disposed) return;
      set({ uid });

      if ((await rooms.fetchMeta(session.code)) === null) {
        finish(session, "notFound");
        return;
      }
      const seat = await rooms.fetchPlayer(session.code, uid);
      if (session.disposed) return;

      if (seat === null) set({ status: "needsJoin" });
      else subscribe(session, uid);
    } catch (error) {
      fail(session, error);
    }
  }

  /** The current room and a fresh deal for it, or an explanation of why not. */
  function prepareDeal() {
    const { code, meta, roomState, players } = get();
    if (code === null || meta === null || roomState === null) return null;

    const participants = selectParticipants(players, meta.hostPlays);
    const [problem] = reviewSetup(meta.mode, meta.roleCounts, participants.length).errors;
    if (problem !== undefined) throw new UserFacingError(problem);

    return {
      code,
      meta,
      deal: dealRoles(
        participants.map((player) => player.uid),
        meta.roleCounts,
      ),
      previousUids: roomState.dealtUids,
      round: roomState.round + 1,
    };
  }

  return {
    ...INITIAL_DATA,

    connect: (code) => {
      if (activeSession !== null) dispose(activeSession, { markOffline: true });
      const session: Session = { code, disposed: false, unsubscribers: [], presence: null };
      activeSession = session;
      set({ ...INITIAL_DATA, code });
      void open(session);
      return () => dispose(session, { markOffline: true });
    },

    join: async (name) => {
      const session = activeSession;
      if (session === null || session.disposed) return;
      const joined = await joinRoom(session.code, name);
      if (session.disposed) return;
      if (!joined) {
        finish(session, "notFound");
        return;
      }
      subscribe(session, await signIn());
    },

    setRoleCounts: async (counts) => {
      const { code } = get();
      if (code !== null) await rooms.updateRoleCounts(code, counts);
    },

    setTimers: async (timers) => {
      const { code } = get();
      if (code !== null) await rooms.updateTimers(code, timers);
    },

    setHostPlays: async (hostPlays) => {
      const { code } = get();
      if (code !== null) await rooms.updateHostPlays(code, hostPlays);
    },

    deal: async () => {
      const next = prepareDeal();
      if (next !== null) await writeDeal(next.code, next.deal, next.previousUids, next.round);
    },

    startGame: async () => {
      const next = prepareDeal();
      if (next === null) return;
      const now = serverNow();
      await writeGameStart(next.code, {
        deal: next.deal,
        previousUids: next.previousUids,
        round: next.round,
        opening: openNight(1, now, next.meta.timers),
        now,
      });
    },

    pickTarget: async (targetUid) => {
      const { code, uid, roomState } = get();
      const step = roomState?.step;
      if (code !== null && uid !== null && step) {
        await night.pickTarget(code, step, uid, targetUid);
      }
    },

    closeRoom: async () => {
      const session = activeSession;
      if (session === null) return;
      await rooms.deleteRoom(session.code);
      finish(session, "closed");
    },
  };
});

export type JoinedRoom = Readonly<{
  code: string;
  uid: string;
  isHost: boolean;
  meta: RoomMeta;
  roomState: RoomState;
  players: readonly Player[];
  ownRole: PrivateInfo | null;
  ownAction: NightAction | null;
  teamPicks: readonly NightAction[];
  announcements: readonly Announcement[];
  engineProblem: string | null;
}>;

/** Everything a joined player's screen needs, or null while it is still loading. */
export function useJoinedRoom(): JoinedRoom | null {
  const { code, uid, meta, roomState, ...rest } = useRoomStore(
    useShallow((store) => ({
      code: store.code,
      uid: store.uid,
      meta: store.meta,
      roomState: store.roomState,
      players: store.players,
      ownRole: store.ownRole,
      ownAction: store.ownAction,
      teamPicks: store.teamPicks,
      announcements: store.announcements,
      engineProblem: store.engineProblem,
    })),
  );

  if (code === null || uid === null || meta === null || roomState === null) return null;
  return { ...rest, code, uid, meta, roomState, isHost: meta.hostUid === uid };
}
