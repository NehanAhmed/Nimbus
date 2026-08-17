export const notificationQueryKeys = {
  /** The current user's notification feed; holds `NotificationsPage`. */
  list: (unreadOnly?: boolean) =>
    ["notifications", unreadOnly ? "unread" : "all"] as const,
};
