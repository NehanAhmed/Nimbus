import type { IssueAction } from "../constants.js";

export type ActivityEntry = {
  id: string;
  issueId: string;
  action: IssueAction;
  meta: Record<string, unknown> | null;
  createdAt: Date;
  user: {
    id: string;
    name: string;
  };
};

export type ActivityListResponse = {
  items: ActivityEntry[];
  total: number;
  limit: number;
  offset: number;
};
