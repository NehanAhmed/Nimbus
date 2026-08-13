import { ISSUE_KEY_PREFIX } from "@nimbus/types/constants.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID_REGEX.test(value);

export const uuidParam = (value: unknown): string | undefined =>
  isUuid(value) ? value : undefined;

/**
 * Matches `NB-123` issue keys. The prefix comes from the shared constant so a
 * rename never drifts between the API and the dashboard.
 */
const ISSUE_KEY_REGEX = new RegExp(`^${ISSUE_KEY_PREFIX}-(\\d+)$`, "i");

export type IssueRef = { kind: "uuid"; id: string } | { kind: "key"; number: number };

/**
 * Parses an issue route param into either a UUID or a `NB-123` key. Returns
 * `null` when the value is neither shape. Express 5 types repeated params as
 * arrays; a single-element array is collapsed to its first value.
 */
export const parseIssueRef = (value: string | string[]): IssueRef | null => {
  const ref = Array.isArray(value) ? value[0] : value;
  if (ref === undefined) return null;
  if (isUuid(ref)) return { kind: "uuid", id: ref };

  const match = ISSUE_KEY_REGEX.exec(ref);
  if (match) {
    return { kind: "key", number: Number(match[1]) };
  }

  return null;
};
