import { ROLES } from "./roles";
import type { PrivateInfo, Role, RoleCounts } from "./types";

/** Returns an integer in [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

/** Cryptographically secure, with rejection sampling to avoid modulo bias. */
export const secureRandomInt: RandomInt = (maxExclusive) => {
  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    [value = 0] = crypto.getRandomValues(buffer);
  } while (value >= limit);
  return value % maxExclusive;
};

/** Fisher–Yates. Returns a new array. */
export function shuffle<T>(items: readonly T[], randomInt: RandomInt = secureRandomInt): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const current = result[i] as T;
    result[i] = result[j] as T;
    result[j] = current;
  }
  return result;
}

export function dealRoles(
  uids: readonly string[],
  counts: RoleCounts,
  randomInt: RandomInt = secureRandomInt,
): ReadonlyMap<string, PrivateInfo> {
  const deck = ROLES.flatMap((role) => Array<Role>(counts[role]).fill(role));
  if (deck.length !== uids.length) {
    throw new Error("Role counts do not match the number of players.");
  }

  const seats = shuffle(uids, randomInt).map((uid, index) => ({
    uid,
    role: deck[index] as Role,
  }));
  const mafiaUids = seats.filter((seat) => seat.role === "mafia").map((seat) => seat.uid);

  return new Map(
    seats.map(({ uid, role }) => [
      uid,
      {
        role,
        mafiaTeamUids: role === "mafia" ? mafiaUids.filter((other) => other !== uid) : [],
        lastSave: null,
      },
    ]),
  );
}
