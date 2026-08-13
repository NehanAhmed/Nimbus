import { ISSUE_KEY_PREFIX } from "@nimbus/types/constants.js";

/** Formats a timestamp as an absolute date-time (e.g. "Aug 13, 2026, 2:30 PM"). */
export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Formats a timestamp as a compact relative time ("just now", "5m ago", …). */
export function formatRelativeTime(value: string): string {
  const then = new Date(value).getTime();
  const seconds = Math.round((Date.now() - then) / 1000);

  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDateTime(value);
}

/** Formats an issue's per-workspace sequence as its human-readable key, e.g. `NB-123`. */
export function formatIssueKey(number: number): string {
  return `${ISSUE_KEY_PREFIX}-${number}`;
}
