import {
  addSprintIssuesSchema,
  createSprintSchema,
  removeSprintIssuesSchema,
  updateSprintSchema,
} from "@nimbus/types/schemas/sprint.js";
import { apiFetch } from "../../../lib/api";

/** A sprint row as returned by `GET /workspace/:ref/sprints`. */
export interface Sprint {
  id: string;
  workspaceId: string;
  name: string;
  goal: string | null;
  /** ISO-8601 timestamps for the planning window; null when unset. */
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  /** Number of issues currently in the sprint (computed server-side). */
  issueCount: number;
}

/** Input to `POST /workspace/:ref/sprints`. */
export interface CreateSprintInput {
  name: string;
  goal?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isActive?: boolean;
}

/** Input to `PATCH /workspace/:ref/sprints/:sprintId`. */
export interface UpdateSprintInput {
  name?: string;
  goal?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  isActive?: boolean;
}

/** Result of adding/removing issues to/from a sprint. */
export interface SprintIssuesResult {
  sprintId: string;
  issueIds: string[];
}

/** `GET /workspace/:ref/sprints` — all sprints, newest first. */
export function fetchSprints(workspaceRef: string): Promise<Sprint[]> {
  return apiFetch<Sprint[]>(`/workspace/${workspaceRef}/sprints`);
}

/** `POST /workspace/:ref/sprints` — creates a sprint. */
export function createSprint(
  workspaceRef: string,
  input: CreateSprintInput,
): Promise<Sprint> {
  const parsed = createSprintSchema.parse(input);
  return apiFetch<Sprint>(`/workspace/${workspaceRef}/sprints`, {
    method: "POST",
    body: JSON.stringify(parsed),
  });
}

/** `PATCH /workspace/:ref/sprints/:sprintId` — partial sprint update. */
export function updateSprint(
  workspaceRef: string,
  sprintId: string,
  input: UpdateSprintInput,
): Promise<Sprint> {
  const parsed = updateSprintSchema.parse(input);
  return apiFetch<Sprint>(
    `/workspace/${workspaceRef}/sprints/${sprintId}`,
    {
      method: "PATCH",
      body: JSON.stringify(parsed),
    },
  );
}

/** `DELETE /workspace/:ref/sprints/:sprintId` — deletes a sprint. */
export function deleteSprint(
  workspaceRef: string,
  sprintId: string,
): Promise<Sprint> {
  return apiFetch<Sprint>(`/workspace/${workspaceRef}/sprints/${sprintId}`, {
    method: "DELETE",
  });
}

/** `POST /workspace/:ref/sprints/:sprintId/issues` — add issues to a sprint. */
export function addIssuesToSprint(
  workspaceRef: string,
  sprintId: string,
  issueIds: string[],
): Promise<SprintIssuesResult> {
  const parsed = addSprintIssuesSchema.parse({ issueIds });
  return apiFetch<SprintIssuesResult>(
    `/workspace/${workspaceRef}/sprints/${sprintId}/issues`,
    {
      method: "POST",
      body: JSON.stringify(parsed),
    },
  );
}

/** `DELETE /workspace/:ref/sprints/:sprintId/issues` — move issues to backlog. */
export function removeIssuesFromSprint(
  workspaceRef: string,
  sprintId: string,
  issueIds: string[],
): Promise<SprintIssuesResult> {
  const parsed = removeSprintIssuesSchema.parse({ issueIds });
  return apiFetch<SprintIssuesResult>(
    `/workspace/${workspaceRef}/sprints/${sprintId}/issues`,
    {
      method: "DELETE",
      body: JSON.stringify(parsed),
    },
  );
}