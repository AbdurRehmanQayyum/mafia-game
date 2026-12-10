/**
 * Checks database.rules.json against the local emulators, acting as separate signed-in
 * users: what the Firebase console's Rules Simulator does by hand.
 *
 *   npm run verify:rules
 */
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";
import {
  connectDatabaseEmulator,
  getDatabase,
  goOffline,
  onDisconnect,
  ref,
  serverTimestamp,
  set,
} from "firebase/database";

const AUTH_URL =
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-api-key";
const DATABASE_URL = "http://127.0.0.1:9000";
const NAMESPACE = "demo-mafia-night-default-rtdb";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const NOW = { ".sv": "timestamp" };
/** The emulator's all-access identity, used only to set up and undo. */
const ADMIN = { admin: true };

const print = (line) => process.stdout.write(`${line}\n`);

async function signUp() {
  const response = await fetch(AUTH_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ returnSecureToken: true }),
  });
  const { localId, idToken } = await response.json();
  return { uid: localId, token: idToken };
}

function request(method, path, who, body) {
  const auth = who?.token ? `&auth=${who.token}` : "";
  return fetch(`${DATABASE_URL}/${path}.json?ns=${NAMESPACE}${auth}`, {
    method,
    headers: who?.admin ? { authorization: "Bearer owner" } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const code = Array.from(
  { length: 4 },
  () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)],
).join("");
const room = `rooms/${code}`;
const at = (path) => (path ? `${room}/${path}` : room);

let passed = 0;
let failed = 0;

function report(ok, expectation, label, status) {
  if (ok) passed++;
  else failed++;
  print(`${ok ? "pass" : "FAIL"}  ${expectation}  ${label}${ok ? "" : `  (HTTP ${status})`}`);
}

async function allow(label, method, path, who, body) {
  const { status } = await request(method, at(path), who, body);
  report(status === 200, "allow", label, status);
}

/** A write that gets through is undone, so one hole does not hide the next. */
async function deny(label, method, path, who, body) {
  const before = await (await request("GET", room, ADMIN)).json();
  const { status } = await request(method, at(path), who, body);
  report(status === 401 || status === 403, "deny ", label, status);
  if (status === 200 && method !== "GET") await request("PUT", room, ADMIN, before);
}

/**
 * The one write a plain web request cannot imitate: the one a phone leaves with the server
 * to be made when its connection drops. It takes the real SDK.
 */
async function checkDisconnect() {
  const app = initializeApp({
    apiKey: "demo-api-key",
    projectId: "demo-mafia-night",
    databaseURL: `https://${NAMESPACE}.firebaseio.com`,
  });
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const database = getDatabase(app);
  connectDatabaseEmulator(database, "127.0.0.1", 9000);

  const { user } = await signInAnonymously(auth);
  const path = at(`players/${user.uid}`);
  const own = ref(database, path);
  await set(own, { ...seat("Phone"), spectator: true });
  const accepted = await onDisconnect(own)
    .update({ connected: false, disconnectedAt: serverTimestamp() })
    .then(() => true, () => false);
  goOffline(database);
  await new Promise((resolve) => setTimeout(resolve, 1500));

  const { connected, disconnectedAt } = await (await request("GET", path, ADMIN)).json();
  const recorded = accepted && connected === false && typeof disconnectedAt === "number";
  report(recorded, "allow", "a dropped connection is recorded", "n/a");
}

const [host, mafia, doctor, detective, civilian, latecomer, outsider] = await Promise.all(
  Array.from({ length: 7 }, signUp),
);
const dealt = [
  [host, "Host", "civilian"],
  [mafia, "Mafia", "mafia"],
  [doctor, "Doctor", "doctor"],
  [detective, "Detective", "detective"],
  [civilian, "Civilian", "civilian"],
];
const roleNode = (role) => ({ role, isMafia: role === "mafia" });
const seat = (name, extra = {}) => ({
  name,
  avatarSeed: name,
  alive: true,
  connected: true,
  isHost: false,
  spectator: false,
  ...extra,
});
const chatLine = (who, name, text) => ({ uid: who.uid, name, text, ts: NOW, kind: "player" });
const phase = (next, extra = {}) => ({ "state/phase": next, "state/step": null, ...extra });

print(`\nRoom ${code}\n\n-- Setting up`);
await allow("the host creates a room", "PATCH", "", host, {
  meta: {
    mode: "full",
    hostUid: host.uid,
    createdAt: NOW,
    hostPlays: true,
    roleCounts: { mafia: 1, doctor: 1, detective: 1, civilian: 2 },
    timers: { mafia: 30, doctor: 20, detective: 20, discussion: 120, voting: 30, lastWords: 10 },
  },
  state: { phase: "lobby", round: 0, nightNumber: 0 },
  [`players/${host.uid}`]: seat("Host", { isHost: true }),
});
await allow("a stranger sees the mode before joining", "GET", "meta/mode", outsider);
await allow("and the phase", "GET", "state/phase", outsider);
for (const [who, name] of dealt.slice(1)) {
  await allow(`${name} joins`, "PUT", `players/${who.uid}`, who, seat(name));
}
await allow("the host changes the role counts in the lobby", "PUT", "meta/roleCounts", host, {
  mafia: 1,
  doctor: 1,
  detective: 1,
  civilian: 2,
});
await allow("the host deals and the first night starts", "PATCH", "", host, {
  ...Object.fromEntries(dealt.map(([who, , role]) => [`private/${who.uid}`, roleNode(role)])),
  "state/phase": "night",
  "state/step": "mafia",
  "state/round": 1,
  "state/nightNumber": 1,
  "state/timerEndsAtMs": Date.now() + 60_000,
  "state/dealtUids": Object.fromEntries(dealt.map(([who]) => [who.uid, true])),
});
await allow("someone arriving late can only watch", "PUT", `players/${latecomer.uid}`, latecomer, {
  ...seat("Late"),
  spectator: true,
});

print("\n-- Roles are private");
await allow("a player reads their own role", "GET", `private/${civilian.uid}`, civilian);
await deny("another player reads it", "GET", `private/${civilian.uid}`, doctor);
await deny("the host reads it", "GET", `private/${civilian.uid}`, host);
await deny("the host reads just the role", "GET", `private/${mafia.uid}/role`, host);
await deny("the host reads just the side", "GET", `private/${mafia.uid}/isMafia`, host);
await deny("a stranger reads it", "GET", `private/${mafia.uid}`, outsider);
await deny("anyone lists every role", "GET", "private", host);

print("\n-- The host cannot trick the database into telling");
await deny("guessing a side by rewriting it", "PUT", `private/${mafia.uid}/isMafia`, host, true);
await deny("guessing the other way", "PUT", `private/${doctor.uid}/isMafia`, host, false);
await deny("making themselves the Detective", "PUT", `private/${host.uid}`, host, roleNode("detective"));
await deny("wiping a role mid-game", "DELETE", `private/${mafia.uid}`, host);
await request("PUT", at("tally"), host, { day: 1, condemnedUid: mafia.uid });
await deny("pretending someone was voted out", "GET", `private/${mafia.uid}/role`, host);
await request("DELETE", at("tally"), ADMIN);

print("\n-- Mafia picks are private");
await allow("the Mafia picks a victim", "PATCH", `night/actions/mafia/${mafia.uid}`, mafia, {
  readyAt: NOW,
  targetUid: civilian.uid,
  pickedAt: NOW,
});
await deny("a civilian reads the pick", "GET", `night/actions/mafia/${mafia.uid}`, civilian);
await deny("a civilian lists the Mafia's picks", "GET", "night/actions/mafia", civilian);
await deny("a latecomer lists them", "GET", "night/actions/mafia", latecomer);
await deny("a civilian poses as the Mafia", "PATCH", `night/actions/mafia/${civilian.uid}`, civilian, {
  readyAt: NOW,
});
await deny("the host clears the night to redo it", "DELETE", "night/actions", host);

print("\n-- The game only moves forward");
await deny("skipping to dusk to peek at votes", "PATCH", "", host, phase("dusk"));
await deny("going back to the lobby mid-game", "PATCH", "", host, phase("lobby"));
await deny("changing the role counts mid-game", "PUT", "meta/roleCounts/mafia", host, 2);
await deny("a player moving the game on", "PATCH", "", mafia, phase("dawn"));
await allow("night ends", "PATCH", "", host, {
  ...phase("dawn"),
  [`private/${doctor.uid}/lastSave`]: { targetUid: doctor.uid, night: 1 },
});
await allow("discussion opens", "PATCH", "", host, phase("discussion"));

print("\n-- Chat");
await allow("a living player talks", "PUT", "chat/m1", civilian, chatLine(civilian, "Civilian", "hello"));
await allow("200 characters", "PUT", "chat/m2", civilian, chatLine(civilian, "Civilian", "a".repeat(200)));
await deny("201 characters", "PUT", "chat/m3", civilian, chatLine(civilian, "Civilian", "a".repeat(201)));
await deny("under someone else's name", "PUT", "chat/m4", civilian, chatLine(civilian, "Doctor", "hi"));
await deny("a spectator talks", "PUT", "chat/m5", latecomer, chatLine(latecomer, "Late", "hi"));
await deny("renaming mid-game to pose as someone", "PUT", `players/${civilian.uid}/name`, civilian, "Doctor");

print("\n-- Votes stay hidden until voting closes");
await allow("voting opens", "PATCH", "", host, phase("vote"));
await deny("chat after voting opens", "PUT", "chat/m6", civilian, chatLine(civilian, "Civilian", "hi"));
await allow("a player votes", "PUT", `votes/${civilian.uid}`, civilian, { target: mafia.uid });
await allow("and reads their own vote", "GET", `votes/${civilian.uid}`, civilian);
await deny("another player reads it", "GET", `votes/${civilian.uid}`, mafia);
await deny("the host reads it", "GET", `votes/${civilian.uid}`, host);
await deny("anyone reads them all", "GET", "votes", mafia);
await deny("a spectator votes", "PUT", `votes/${latecomer.uid}`, latecomer, { target: mafia.uid });
await deny("a vote for something that is not a player", "PUT", `votes/${doctor.uid}`, doctor, {
  target: "everyone",
});
await allow("voting closes", "PATCH", "", host, phase("dusk"));
await allow("now everyone reads the votes", "GET", "votes", mafia);
await deny("reopening the vote after reading it", "PATCH", "", host, phase("vote"));

print("\n-- Being voted out");
await allow("the vote is counted", "PUT", "tally", host, { day: 1, condemnedUid: civilian.uid });
await deny("the host reads the role while they still stand", "GET", `private/${civilian.uid}/role`, host);
await allow("they are eliminated", "PUT", `players/${civilian.uid}/alive`, host, false);
await allow("now the role can be announced", "GET", `private/${civilian.uid}/role`, host);
await deny("announcing a false one", "PUT", `reveals/${civilian.uid}`, host, "mafia");
await allow("announcing the true one", "PUT", `reveals/${civilian.uid}`, host, "civilian");
await deny("the host revives them", "PUT", `players/${civilian.uid}/alive`, host, true);
await deny("they revive themselves", "PUT", `players/${civilian.uid}/alive`, civilian, true);
await request("DELETE", at(`players/${civilian.uid}`), ADMIN);
await deny("the host re-seats them alive", "PUT", `players/${civilian.uid}`, host, seat("Civilian"));
await deny("they re-seat themselves alive", "PUT", `players/${civilian.uid}`, civilian, {
  ...seat("Civilian"),
  spectator: true,
});
await allow("they come back to watch", "PUT", `players/${civilian.uid}`, civilian, {
  ...seat("Civilian"),
  spectator: true,
  alive: false,
});
await deny("an eliminated player talks", "PUT", "chat/m7", civilian, chatLine(civilian, "Civilian", "hi"));

print("\n-- People outside the room");
for (const path of ["meta", "state", "players", "announcements", "chat", "tally", "reveals"]) {
  await deny(`a stranger reads ${path}`, "GET", path, outsider);
}
await deny("signed out entirely", "GET", "state/phase", null);
const listing = await request("GET", "rooms", outsider);
report(listing.status === 401, "deny ", "anyone lists the rooms", listing.status);

print("\n-- Presence");
await checkDisconnect();
await deny("marking someone else offline", "PUT", `players/${doctor.uid}/connected`, host, false);
await deny("dropping a player who is here", "PATCH", "", host, {
  [`departed/${doctor.uid}`]: "Doctor",
  [`players/${doctor.uid}/alive`]: false,
});

print("\n-- Ending");
await deny("the host deletes only the game state", "DELETE", "state", host);
await deny("the host deletes only the settings", "DELETE", "meta", host);
await allow("the host ends the game", "PATCH", "", host, phase("ended"));
await allow("every role can now be shown", "GET", `private/${mafia.uid}/role`, host);
await deny("resuming it after looking", "PATCH", "", host, phase("night"));
await deny("a new game that keeps the old roles", "PATCH", "", host, phase("lobby"));
await allow("a new game, roles wiped", "PATCH", "", host, {
  ...phase("lobby", { "state/nightNumber": 0, "state/dealtUids": null }),
  ...Object.fromEntries(dealt.map(([who]) => [`private/${who.uid}`, null])),
  departed: null,
  tally: null,
  reveals: null,
  votes: null,
  chat: null,
  "night/actions": null,
});
await deny("someone else closes the room", "DELETE", "", mafia);
await allow("the host closes the room", "DELETE", "", host);

print(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
