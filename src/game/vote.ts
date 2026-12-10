/** The day vote: who may cast one, which ones count, and whom they condemn. */
import { ABSTAIN } from "./constants";
import type { Ballots, Player, RoomState } from "./types";

export type VoteGroup = Readonly<{ choice: string; voterUids: readonly string[] }>;

export function canVote(state: RoomState, player: Player | undefined): boolean {
  return (
    state.phase === "vote" &&
    player !== undefined &&
    player.alive &&
    state.dealtUids.includes(player.uid)
  );
}

/** Only a living player's vote counts, and only for a living player or nobody. */
export function validBallots(ballots: Ballots, livingUids: ReadonlySet<string>): Ballots {
  return Object.fromEntries(
    Object.entries(ballots).filter(
      ([voter, choice]) => livingUids.has(voter) && (choice === ABSTAIN || livingUids.has(choice)),
    ),
  );
}

/** Choices by votes received, most first, with abstentions last. */
export function groupBallots(ballots: Ballots): readonly VoteGroup[] {
  const groups = new Map<string, string[]>();
  for (const [voter, choice] of Object.entries(ballots)) {
    groups.set(choice, [...(groups.get(choice) ?? []), voter]);
  }
  return Array.from(groups, ([choice, voterUids]) => ({ choice, voterUids })).sort(
    (a, b) =>
      Number(a.choice === ABSTAIN) - Number(b.choice === ABSTAIN) ||
      b.voterUids.length - a.voterUids.length,
  );
}

export function votesFor(ballots: Ballots, uid: string): number {
  return Object.values(ballots).filter((choice) => choice === uid).length;
}

/** The one player with the most votes. Nobody on a tie, or when everyone abstained. */
export function condemnedBy(ballots: Ballots): string | null {
  const [first, second] = groupBallots(ballots).filter(({ choice }) => choice !== ABSTAIN);
  if (first === undefined || second?.voterUids.length === first.voterUids.length) return null;
  return first.choice;
}
