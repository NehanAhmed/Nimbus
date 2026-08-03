import { db } from "../db/index.js";
import { activityLog } from "../db/schema.js";
import type { IssueAction } from "@nimbus/types/constants.js";

export type ActivityEntryInput = {
  issueId: string;
  userId: string;
  action: IssueAction;
  meta?: Record<string, unknown>;
};

export const logActivities = async (
  entries: ActivityEntryInput[],
): Promise<boolean> => {
  if (entries.length === 0) return true;

  try {
    await db.insert(activityLog).values(
      entries.map(({ issueId, userId, action, meta }) => ({
        issueId,
        userId,
        action,
        meta: meta ?? {},
      })),
    );
    return true;
  } catch (error) {
    console.error(
      `Failed to log activity for issue ${entries[0]?.issueId}:`,
      error,
    );
    return false;
  }
};

export const logActivity = (
  issueId: string,
  userId: string,
  action: IssueAction,
  meta: Record<string, unknown> = {},
): Promise<boolean> => logActivities([{ issueId, userId, action, meta }]);
