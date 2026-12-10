# Mafia Night

A web app that replaces the paper chits in an in-person game of Mafia. Every player joins on their own phone.

- **Quick Assign**: deals secret roles; the group plays out loud.
- **Full Game**: the app moderates night actions, announcements, day chat, voting, last words and the winner.

## Status

| Milestone | Scope | State |
| --- | --- | --- |
| 1 | Scaffold, static export, theme, home screen | Done |
| 2 | Firebase auth, create/join, presence, member strip, spectators | Done |
| 3 | Quick Assign end to end | Done |
| 4 | Night engine, announcements, phase theming | Done |
| 5 | Day chat, voting, last words, win detection, end screen | Done |
| 6 | Polish, host controls, reconnect, phone tabs | Done |
| 7 | Database rules hardening and deployment | Next |

Milestones 2 to 6 have been tested against the local Firebase emulators, not yet against a hosted project.

## Develop

Requires Node 24.12 or newer (the Firebase SDK's declared minimum).

```sh
npm install
npm run dev
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run build` | Static export into `out/` |
| `npm run emulators` | Local Firebase auth, database and hosting (needs the Firebase CLI and Java) |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint, including layer boundaries and a `console` ban |

## Run it without a Firebase project

1. Put `NEXT_PUBLIC_FIREBASE_USE_EMULATOR=true` in `.env.local`.
2. `npm run build`
3. `npm run emulators`
4. Open http://localhost:5005. For more players use http://127.0.0.1:5005, http://p3.localhost:5005, http://p4.localhost:5005 and so on, since each address has its own identity. A Full Game needs five.

Set the flag back to `false` and rebuild before deploying.

## Connect your Firebase project

1. In the [Firebase console](https://console.firebase.google.com) create a project.
2. Create a **Realtime Database** in locked mode.
3. Enable **Anonymous** sign-in under Authentication.
4. Add a Web app and copy its config into `.env.local` (see `.env.example`).
5. Paste `database.rules.json` into the Realtime Database **Rules** tab and publish.

## Deploy

`npm run build` writes a static site to `out/`. Host it anywhere, for example `firebase deploy --only hosting,database --project <your-project-id>`.

## When someone drops out

- A refresh rejoins automatically, with the same role.
- During a game, the host's screen and the screens of everyone still playing are kept awake, so an automatic lock does not count as leaving. Locking the phone by hand or switching apps still does, and a phone may refuse, for instance on low battery.
- A player who is away for 30 seconds during a game is out of it, without their role being revealed. The host can keep them as eliminated, remove them from the room, or end the game.
- The game runs in the host's browser, so the host should keep that tab open. After a minute without the host, everyone else sees a "paused" screen until they return.

## Security

`database.rules.json` is the enforcement. The UI hiding something is never what keeps it secret.

- `private/$uid` is readable only by that player. The host writes it and can read back just the role, and only when the whole table is about to learn it: for the player who has just been voted out, and for everyone once the game is over. The rules also reject a published role that does not match the real one.
- One exception, needed to decide the winner: once a player has left or been removed, the host can read whether they were Mafia (not their exact role). The app never shows it. The database only allows it after that player has been disconnected for about 30 seconds or has been removed from the room, and either way they cannot return to that game. A player's connection status can only be written by that player.
- Nobody can list rooms. The player list is readable only by people in the room.
- Players cannot change the phase, role counts, or their own alive and spectator flags.
- A night action can only be written by a living player whose role matches the step. The rules also block Mafia targeting Mafia, a Doctor saving the same player two nights running, and a second Detective check.
- A Detective can read one extra fact, whether their chosen suspect is Mafia, and only after committing to that suspect. The rules reject a false verdict, so the host can announce it without reading any role.
- A vote is readable only by its voter until voting closes, the host included.
- Chat accepts at most 200 characters, under the sender's own name, from living players during discussion. An eliminated player gets one last-words message inside a short window. Messages are shown as plain text.

**Trust boundary.** The host's browser performs the shuffle and runs the game. The app never shows the host anyone's role, but a host who instruments their own client or watches its network traffic could learn them: from the outgoing deal, or from the night actions, which are keyed by player. This matches the paper version, where the organiser folds the chits. Everything between players is enforced by the database.

Closing a room deletes its data. Abandoned rooms have to be removed by hand in the Firebase console.

## Layers

| Path | Layer | May depend on |
| --- | --- | --- |
| `src/game/` | Domain: pure TypeScript | nothing |
| `src/firebase.ts`, `src/repo/` | Infrastructure: Realtime Database | domain |
| `src/store/` | Application: zustand stores | domain, infrastructure |
| `src/app/`, `src/components/` | Presentation | domain, application |
