# Mafia Night

A web app that replaces the paper chits in an in-person game of Mafia. Every player joins on their own phone.

- **Quick Assign**: deals secret roles; the group plays out loud.
- **Full Game**: the app moderates night actions, announcements, voting and the winner. Nights work today; voting and the winner come in Milestone 5, so discussion currently leads straight back into night.

## Status

| Milestone | Scope | State |
| --- | --- | --- |
| 1 | Scaffold, static export, theme, home screen | Done |
| 2 | Firebase auth, create/join, presence, member strip, spectators | Done |
| 3 | Quick Assign end to end | Done |
| 4 | Night engine, announcements, phase theming | Done |
| 5 | Day, voting, win detection, end screen | Next |
| 6 | Polish and host controls | |
| 7 | Database rules hardening and deployment | |

Milestones 2 to 4 have been tested against the local Firebase emulators, not yet against a hosted project.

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

## Security

`database.rules.json` is the enforcement. The UI hiding something is never what keeps it secret.

- `private/$uid` is readable only by that player. The host can write it and cannot read it back.
- Nobody can list rooms. The player list is readable only by people in the room.
- Players cannot change the phase, role counts, or their own alive and spectator flags.
- A night action can only be written by a living player whose role matches the step. The rules also block Mafia targeting Mafia, a Doctor saving the same player two nights running, and a second Detective check.
- A Detective can read one extra fact, whether their chosen suspect is Mafia, and only after committing to that suspect. The rules reject a false verdict, so the host can announce it without reading any role.

**Trust boundary.** The host's browser performs the shuffle and runs the game. The app never shows the host anyone's role, but a host who instruments their own client or watches its network traffic could learn them: from the outgoing deal, or from the night actions, which are keyed by player. This matches the paper version, where the organiser folds the chits. Everything between players is enforced by the database.

Closing a room deletes its data. Abandoned rooms have to be removed by hand in the Firebase console.

## Layers

| Path | Layer | May depend on |
| --- | --- | --- |
| `src/game/` | Domain: pure TypeScript | nothing |
| `src/firebase.ts`, `src/repo/` | Infrastructure: Realtime Database | domain |
| `src/store/` | Application: zustand stores | domain, infrastructure |
| `src/app/`, `src/components/` | Presentation | domain, application |
