/**
 * Timestamp parsing helpers.
 *
 * The API emits timestamps like "2026-04-22 17:51:18" (space-separated, no
 * timezone). We normalize to ISO so `Date.parse` is reliable across browsers.
 */

/** Parse an API timestamp to epoch ms. Returns 0 when unparsable. */
export function parseTimestamp(raw: string): number {
  if (typeof raw !== "string" || raw.trim().length === 0) return 0;
  // "YYYY-MM-DD HH:mm:ss" -> "YYYY-MM-DDTHH:mm:ss"
  const iso = raw.trim().replace(" ", "T");
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

/** Compact, human-friendly relative time (e.g. "3h ago", "just now"). */
export function relativeTime(timestampMs: number, now = Date.now()): string {
  if (!timestampMs) return "unknown time";
  const diff = now - timestampMs;
  if (diff < 0) return "scheduled";
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}
