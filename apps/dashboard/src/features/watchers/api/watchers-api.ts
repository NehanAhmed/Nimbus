import { apiFetch } from "../../../lib/api";

/** A watcher as returned by `GET .../issues/:issueRef/watchers`. */
export interface IssueWatcher {
  id: string;
  name: string;
}

/** `GET .../watchers` — the member names currently watching an issue. */
export function fetchIssueWatchers(
  workspaceRef: string,
  issueId: string,
): Promise<{ items: IssueWatcher[]; watching: boolean }> {
  return apiFetch(`/workspace/${workspaceRef}/issues/${issueId}/watchers`);
}

/** `GET .../watchers/me` — whether the current member watches the issue. */
export function fetchWatchStatus(
  workspaceRef: string,
  issueId: string,
): Promise<{ watching: boolean }> {
  return apiFetch(`/workspace/${workspaceRef}/issues/${issueId}/watchers/me`);
}

/** `POST .../watchers` — the current member starts watching. */
export function addSelfAsWatcher(
  workspaceRef: string,
  issueId: string,
): Promise<{ watching: true }> {
  return apiFetch(`/workspace/${workspaceRef}/issues/${issueId}/watchers`, {
    method: "POST",
  });
}

/** `DELETE .../watchers` — the current member stops watching. */
export function removeSelfAsWatcher(
  workspaceRef: string,
  issueId: string,
): Promise<{ watching: false }> {
  return apiFetch(`/workspace/${workspaceRef}/issues/${issueId}/watchers`, {
    method: "DELETE",
  });
}