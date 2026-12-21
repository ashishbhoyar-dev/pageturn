/**
 * The digest Next.js attaches to errors thrown on the server. It is a hash
 * that matches the server-side log entry and is safe to show; the error's
 * message is not, so callers never render it. Returns null for anything else.
 */
export function getErrorDigest(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" && digest ? digest : null;
}
