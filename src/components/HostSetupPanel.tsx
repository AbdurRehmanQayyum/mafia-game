"use client";

import { Play, Shuffle } from "lucide-react";
import { CloseRoomButton } from "@/components/CloseRoomButton";
import { useAsyncTask } from "@/components/hooks/useAsyncTask";
import { RoleStepper } from "@/components/RoleStepper";
import { TimerSettings } from "@/components/TimerSettings";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Panel } from "@/components/ui/Panel";
import { ROLES } from "@/game/roles";
import {
  adjustRoleCount,
  countRoles,
  fillCivilians,
  reviewSetup,
  selectParticipants,
} from "@/game/setup";
import { useRoomStore, type JoinedRoom } from "@/store/roomStore";

export function HostSetupPanel({ room }: Readonly<{ room: JoinedRoom }>) {
  const setRoleCounts = useRoomStore((store) => store.setRoleCounts);
  const setHostPlays = useRoomStore((store) => store.setHostPlays);
  const setTimers = useRoomStore((store) => store.setTimers);
  const deal = useRoomStore((store) => store.deal);
  const startGame = useRoomStore((store) => store.startGame);
  const settings = useAsyncTask();
  const dealing = useAsyncTask();

  const { mode, roleCounts, hostPlays, timers } = room.meta;
  const playerCount = selectParticipants(room.players, hostPlays).length;
  const { errors, warnings } = reviewSetup(mode, roleCounts, playerCount);
  const isFullGame = mode === "full";
  const StartIcon = isFullGame ? Play : Shuffle;
  let startLabel = room.roomState.round > 0 ? "Reshuffle" : "Deal roles";
  if (isFullGame) startLabel = "Start game";

  return (
    <Panel title="Set up roles">
      <ul className="flex flex-col gap-2">
        {ROLES.map((role) => (
          <RoleStepper
            key={role}
            role={role}
            count={roleCounts[role]}
            onStep={(delta) =>
              settings.run(() => setRoleCounts(adjustRoleCount(roleCounts, role, delta)))
            }
          />
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p className="text-sm tabular-nums">
          <strong className={countRoles(roleCounts) === playerCount ? "text-doctor" : "text-accent"}>
            {countRoles(roleCounts)} roles
          </strong>{" "}
          for {playerCount} players
        </p>
        <button
          type="button"
          onClick={() =>
            settings.run(() => setRoleCounts(fillCivilians(roleCounts, playerCount)))
          }
          className="min-h-11 text-sm font-semibold text-accent hover:underline"
        >
          Fill with Civilians
        </button>
      </div>

      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        I&apos;m playing too
        <input
          type="checkbox"
          checked={hostPlays}
          onChange={(event) => settings.run(() => setHostPlays(event.target.checked))}
          className="size-5 accent-accent-strong"
        />
      </label>

      {isFullGame && (
        <TimerSettings timers={timers} onChange={(next) => settings.run(() => setTimers(next))} />
      )}

      {errors.length > 0 && (
        <ul aria-live="polite" className="flex flex-col gap-1 text-sm text-accent">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      {warnings.map((warning) => (
        <p key={warning} className="text-sm text-detective">
          {warning}
        </p>
      ))}

      <Button
        disabled={errors.length > 0 || dealing.isPending}
        onClick={() => dealing.run(isFullGame ? startGame : deal)}
      >
        <StartIcon aria-hidden className="size-4" />
        {startLabel}
      </Button>
      <ErrorText message={dealing.error ?? settings.error} />
      <CloseRoomButton />
    </Panel>
  );
}
