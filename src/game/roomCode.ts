import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "./constants";

export type RandomBytes = (length: number) => Uint8Array;

const secureRandomBytes: RandomBytes = (length) =>
  crypto.getRandomValues(new Uint8Array(length));

export function generateRoomCode(randomBytes: RandomBytes = secureRandomBytes): string {
  // The alphabet size (32) divides 256, so the modulo introduces no bias.
  return Array.from(randomBytes(ROOM_CODE_LENGTH), (byte) =>
    ROOM_CODE_ALPHABET.charAt(byte % ROOM_CODE_ALPHABET.length),
  ).join("");
}

/** Coerces partial user input into the characters a room code may contain. */
export function sanitizeRoomCode(input: string): string {
  return Array.from(input.toUpperCase())
    .filter((char) => ROOM_CODE_ALPHABET.includes(char))
    .join("")
    .slice(0, ROOM_CODE_LENGTH);
}

/** Returns the canonical code, or null when the input is not a complete valid code. */
export function parseRoomCode(input: string | null): string | null {
  if (input === null) return null;
  const candidate = input.trim().toUpperCase();
  const isValid =
    candidate.length === ROOM_CODE_LENGTH && sanitizeRoomCode(candidate) === candidate;
  return isValid ? candidate : null;
}
