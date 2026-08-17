import { apiFetch } from "../../../lib/api";
import type { Paginated } from "../../issues/api/issues-api";

/**
 * A notification row as returned by the notification endpoints. The server
 * joins the issue + workspace + actor so the bell can render a fully linked
 * item without extra lookups.
 */
export interface NotificationItem {
  id: string;
  type: "assigned" | "mentioned" | "status_changed" | "commented";
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
  issueId: string;
  issueNumber: number;
  issueTitle: string;
  workspaceId: string;
  workspaceSlug: string;
  workspaceName: string;
  actorId: string | null;
  actorName: string | null;
}

/** `GET /notifications` result envelope. */
export interface NotificationsPage extends Paginated<NotificationItem> {
  unreadCount: number;
}

/** `GET /notifications` — newest first, optional unread-only filter. */
export function fetchNotifications(filters: {
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
} = {}): Promise<NotificationsPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined) continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return apiFetch<NotificationsPage>(`/notifications${query ? `?${query}` : ""}`);
}

/** `PATCH /notifications/:notificationId/read` — marks one notification read. */
export function markNotificationRead(
  notificationId: string,
): Promise<{ id: string; readAt: string | null }> {
  return apiFetch(`/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
}

/** `PATCH /notifications/read-all` — marks every notification read. */
export function markAllNotificationsRead(): Promise<null> {
  return apiFetch("/notifications/read-all", {
    method: "PATCH",
  });
}
