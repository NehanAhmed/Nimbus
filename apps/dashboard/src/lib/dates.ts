import type { IssueStatus } from "@nimbus/types/constants.js";

const DAY_MS = 86_400_000;

/**
 * Date helpers for the issue planning window. Due/start dates are day-granular:
 * the picker yields a calendar day, which is stored as that day at 00:00 UTC
 * (`YYYY-MM-DDT00:00:00.000Z`). Grouping and formatting always read the UTC
 * date part (`slice(0, 10)`), so a date means the same day for every viewer
 * regardless of timezone.
 */

/** Converts a picked calendar day to its UTC-midnight ISO timestamp. */
export function calendarDayToIso(date: Date): string {
  return new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  ).toISOString();
}

/** The UTC `YYYY-MM-DD` date part of an ISO timestamp (e.g. `2026-08-20`). */
export function isoToUtcDay(iso: string): string {
  return iso.slice(0, 10);
}

/** Humanized day, read in UTC so the label always matches the stored date. */
export function formatDay(iso: string): string {
  const [year, month, day] = isoToUtcDay(iso)
    .split("-")
    .map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" },
  );
}

/**
 * An issue is overdue once its due day has fully passed (the stored timestamp
 * is due-day 00:00 UTC, so that is `now >= due + 24h`). Done issues are never
 * overdue.
 */
export function isIssueOverdue(
  dueDate: string | null,
  status: IssueStatus,
): boolean {
  if (!dueDate || status === "done") return false;
  return Date.now() >= new Date(dueDate).getTime() + DAY_MS;
}
