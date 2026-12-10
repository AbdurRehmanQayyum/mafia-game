# Mafia Night

A web app that replaces the paper chits in an in-person game of Mafia. Every player joins on their own phone with a four-character room code.

- **Quick Assign** (3 to 20 players): deals secret roles; the group plays out loud.
- **Full Game** (5 to 20 players): the app moderates night actions, announcements, day chat, voting, last words and the winner.

It is a static site with no server of its own. Firebase Realtime Database syncs the phones, and its security rules keep the secrets.

## Set up

Requires Node 24.12 or newer (the Firebase SDK's declared minimum).

1. In the [Firebase console](https://console.firebase.google.com) create a project.
2. Create a **Realtime Database** in locked mode.
3. Enable **Anonymous** sign-in under Authentication.
4. Add a Web app and copy its config into `.env.local` (see `.env.example`).
5. Publish the database rules (below).
6. `npm install`, then `npm run dev` and open http://localhost:3000.

## Deploy

**Rules first**, and again whenever `database.rules.json` changes. Either paste the file into the Realtime Database **Rules** tab and publish, or:

```sh
firebase deploy --only database --project <your-project-id>
```

**Then the site.** The values in `.env.local` are baked in at build time, so check that `NEXT_PUBLIC_FIREBASE_USE_EMULATOR` is `false`.

```sh
npm run build
firebase deploy --only hosting --project <your-project-id>
```

The build is a plain folder, `out/`, so you can instead drag it onto [Netlify Drop](https://app.netlify.com/drop) or run `vercel`.

Afterwards, open the site on a phone, create a room, and join it from a second phone using the share link.

Rules and site should be updated together: an old tab running an old build may be refused by newer rules.

## How to play

The host creates a room, shares the link, sets how many of each role there are, and starts. The host can play too.

| Role | How many | At night |
| --- | --- | --- |
| Mafia | 1 or more | Picks a victim. Every Mafia must pick the same player, or nobody dies. |
| Doctor | 0 to 2 | Saves one player, themselves included, but not the same one two nights running. |
| Detective | 0 to 2 | Accuses one player and privately learns whether that was right. |
| Civilian | the rest | Sleeps. |

Each round of a Full Game:

1. **Night.** Mafia, Doctor and Detective act in turn. Everyone else sees the same sleeping screen throughout.
2. **Dawn.** The app says who died, or that the Doctor saved a life, and whether the Detective was right. A night victim's role stays hidden.
3. **Discussion.** Talk out loud or in the chat.
4. **Vote.** The player with the most votes is out and their role is revealed. A tie, or everyone abstaining, removes nobody.

The Town wins when no Mafia are left. The Mafia win as soon as they can no longer be outvoted. Anyone eliminated gets ten seconds for last words, then watches.

The host's controls skip a countdown, add 30 seconds to the discussion or vote, remove a player, end the game, start a new one with the same players, or close the room.

## When someone drops out

- A refresh rejoins automatically, with the same role.
- During a game, the host's screen and the screens of everyone still playing are kept awake, so an automatic lock does not count as leaving. Locking the phone by hand or switching apps still does, and a phone may refuse, for instance on low battery.
- A player who is away for 30 seconds during a game is out of it, without their role being revealed. The host can keep them as eliminated, remove them from the room, or end the game.
- The game runs in the host's browser, so the host should keep that tab open. After a minute without the host, everyone else sees a "paused" screen until they return.

## Security

`database.rules.json` is the enforcement. The UI hiding something is never what keeps it secret.

**Players**

- Until the game reveals a role to the table, only its owner can read it. The exceptions are part of the game: Mafia know who their teammates are and see each other's night picks, and a Detective learns whether the one suspect they have committed to is Mafia.
- A vote is readable only by its voter until voting closes.
- Players cannot change the phase, the settings, any role, or who is alive, and cannot rename themselves mid-game.
- Only a living player with the matching role can act at night. Only living players can vote or chat, chat is limited to 200 characters under the sender's own name, and it is shown as plain text.
- Someone outside a room can read only what joining needs: its mode, who hosts it and which phase it is in. Nobody can list rooms.

**The host** runs the game, but the database does not simply take its word:

- It cannot read anyone's vote before voting closes.
- A role opens to the host only when the whole table is about to learn it: for a player eliminated by a vote, or for everyone once the game is over. Neither can be undone, so nobody can look and carry on.
- A role is written once when dealt. The host cannot edit it, or find it out by guessing.
- The game only moves forward: no jumping ahead and back, replaying a night or reviving a player.
- One exception, needed to decide the winner: once a player has left or been removed, the host can read whether they were Mafia (not their exact role). The app never shows it, and that player cannot return to the game.

**Trust boundary.** The host's browser performs the shuffle and runs the game. The app never shows the host anyone's role, but a host who instruments their own client or watches its network traffic could learn them: from the outgoing deal, or from the night actions, which are keyed by player. The database also cannot count votes, so a tampered host could eliminate the wrong player, in full view of the ballots. This matches the paper version, where the organiser folds the chits. Everything between players is enforced by the database.

**Housekeeping.** Closing a room deletes its data. Abandoned rooms stay until you remove them by hand in the Firebase console.

### Check the rules

```sh
npm run verify:rules
```

This starts the local emulators and acts as several separate users, checking what each is allowed and refused. It needs the Firebase CLI and Java, and `npm run emulators` must not already be running.

To spot-check your own project instead, open **Rules Playground** on the Rules tab while a game is running, sign in as a made-up user id, and confirm that reading each of these is denied:

- `/rooms/CODE/private/PLAYER_ID`
- `/rooms/CODE/night/actions/mafia/PLAYER_ID`
- `/rooms/CODE/votes/PLAYER_ID`

## Development

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run build` | Static export into `out/` |
| `npm run emulators` | Local Firebase auth, database and hosting (needs the Firebase CLI and Java) |
| `npm run verify:rules` | Check the database rules |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint, including layer boundaries and a `console` ban |

To play without a Firebase project:

1. Put `NEXT_PUBLIC_FIREBASE_USE_EMULATOR=true` in `.env.local`.
2. `npm run build`
3. `npm run emulators`
4. Open http://localhost:5005. For more players use http://127.0.0.1:5005, http://p3.localhost:5005, http://p4.localhost:5005 and so on, since each address has its own identity.

### Layers

| Path | Layer | May depend on |
| --- | --- | --- |
| `src/game/` | Domain: pure TypeScript | nothing |
| `src/firebase.ts`, `src/repo/` | Infrastructure: Realtime Database | domain |
| `src/store/` | Application: zustand stores | domain, infrastructure |
| `src/app/`, `src/components/` | Presentation | domain, application |
