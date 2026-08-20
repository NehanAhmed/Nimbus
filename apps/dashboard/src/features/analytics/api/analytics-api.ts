import type { IssuePriority, IssueStatus, IssueType } from "@nimbus/types/constants.js";
import { apiFetch } from "../../../lib/api";

/** Count per bucket in a distribution (status/priority/type). */
export interface DistributionBucket<T extends string> {
  key: T;
  count: number;
}

/** A label distribution row (label display name + color resolved server-side). */
export interface LabelDistributionRow {
  labelId: string;
  name: string;
  color: string;
  count: number;
}

/** Per-assignee workload: open-issue count plus total estimate. */
export interface WorkloadRow {
  assigneeId: string;
  name: string;
  avatarUrl: string | null;
  count: number;
  estimateTotal: number;
}

/** Issues completed per ISO week, oldest first, for the last 8 weeks. */
export interface VelocityRow {
  week: string;
  count: number;
}

/** Daily ideal vs. actual remaining points for the active sprint, or null. */
export interface Burndown {
  sprintId: string;
  name: string;
  startDate: string;
  endDate: string;
  totalPoints: number;
  ideal: number[];
  actual: number[];
}

/** The complete analytics payload from `GET /workspace/:ref/analytics`. */
export interface WorkspaceAnalytics {
  overview: {
    total: number;
    open: number;
    done: number;
    /** 0–100, rounded. */
    completionRate: number;
    /** Mean days to complete done issues, one decimal. */
    avgCycleTimeDays: string;
    /** Sum of estimates across open issues. */
    openEstimateTotal: number;
  };
  statusDistribution: DistributionBucket<IssueStatus>[];
  priorityDistribution: DistributionBucket<IssuePriority>[];
  typeDistribution: DistributionBucket<IssueType>[];
  labelDistribution: LabelDistributionRow[];
  workload: WorkloadRow[];
  velocity: VelocityRow[];
  burndown: Burndown | null;
}

/** `GET /workspace/:ref/analytics` — read-only aggregate view for members. */
export function fetchWorkspaceAnalytics(
  workspaceRef: string,
): Promise<WorkspaceAnalytics> {
  return apiFetch<WorkspaceAnalytics>(`/workspace/${workspaceRef}/analytics`);
}
