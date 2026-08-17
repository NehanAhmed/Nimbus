import { useQuery } from "@tanstack/react-query";
import { fetchNotifications } from "../api/notifications-api";
import { notificationQueryKeys } from "./query-keys";

const NOTIFICATION_PAGE_SIZE = 50;

/**
 * `useQuery` wrapper for the current user's notification feed, newest first.
 * Holds the first page plus `unreadCount` for the bell badge. When
 * `unreadOnly` is true the cache is separate so the dropdown never shows the
 * "mark all read" list and the unread badge share mutation churn.
 */
export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: notificationQueryKeys.list(unreadOnly),
    queryFn: () =>
      fetchNotifications({ limit: NOTIFICATION_PAGE_SIZE, unreadOnly }),
  });
}

/** The unread count, derived from the "all" feed (or the unread feed when enabled). */
export function useUnreadNotificationCount() {
  const all = useNotifications(false);
  const unread = useNotifications(true);
  return {
    count: unread.data?.total ?? all.data?.unreadCount ?? 0,
    isLoading: unread.isLoading || all.isLoading,
  };
}
