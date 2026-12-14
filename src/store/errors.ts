/** An expected failure whose message is written for the player. */
export class UserFacingError extends Error {
  override name = "UserFacingError";
}

export function describeError(error: unknown): string {
  if (error instanceof UserFacingError) return error.message;

  const message = error instanceof Error ? error.message : "";
  if (/permission[_ ]denied/i.test(message)) {
    return "The database refused the request. Check that database.rules.json is published.";
  }
  if (/auth\/(operation-not-allowed|admin-restricted-operation)/.test(message)) {
    return "Anonymous sign-in is turned off in the Firebase console.";
  }
  if (/network|offline/i.test(message)) {
    return "No connection. Check your network and try again.";
  }
  return "Something went wrong. Please try again.";
}
