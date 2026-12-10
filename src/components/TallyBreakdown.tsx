import { ABSTAIN } from "@/game/constants";
import { nameOf } from "@/game/playerName";
import type { Player, Tally } from "@/game/types";
import { groupBallots } from "@/game/vote";

/** Who voted for whom, shown only after a vote has closed. */
export function TallyBreakdown({
  tally,
  players,
}: Readonly<{ tally: Tally; players: readonly Player[] }>) {
  const groups = groupBallots(tally.ballots);
  if (groups.length === 0) return <p className="text-sm text-muted">Nobody voted.</p>;

  return (
    <ul className="flex w-full flex-col gap-2 text-left">
      {groups.map(({ choice, voterUids }) => (
        <li
          key={choice}
          className={`rounded-xl border p-3 ${
            choice === tally.condemnedUid ? "border-accent bg-accent/15" : "border-line"
          }`}
        >
          <p className="flex items-center justify-between gap-3 font-semibold">
            <span className="min-w-0 truncate">
              {choice === ABSTAIN ? "Abstained" : nameOf(players, choice)}
            </span>
            <span className="shrink-0 tabular-nums">
              {voterUids.length} {voterUids.length === 1 ? "vote" : "votes"}
            </span>
          </p>
          <p className="text-xs wrap-break-word text-muted">
            {voterUids.map((uid) => nameOf(players, uid)).join(", ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
