import { Bell, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import type { IssueStatus } from "@nimbus/types/constants.js";
import { statusLabel } from "../issues/status-badge";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from "../../features/notifications/queries/use-notification-read";
import {
  useNotifications,
  useUnreadNotificationCount,
} from "../../features/notifications/queries/use-notifications";
import type { NotificationItem } from "../../features/notifications/api/notifications-api";
import { formatIssueKey, formatRelativeTime } from "../../lib/format";

/**
 * Notification bell in the dashboard header. Shows the unread badge, a
 * dropdown of the newest notifications (joined with issue/workspace/actor by
 * the server), and marks items read on open. Clicking an item navigates to its
 * issue; "Mark all read" clears the list.
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const { data, isLoading } = useNotifications();
  const { count: unreadCount } = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const handleOpen = () => {
    if (!unreadCount) return;
    markAllRead.mutate();
  };

  const handleSelect = (item: NotificationItem) => {
    if (!item.readAt) {
      markRead.mutate(item.id);
    }
    navigate(
      `/workspaces/${item.workspaceSlug}/issues/${item.issueId}`,
    );
  };

  const items = data?.items ?? [];

  return (
    <DropdownMenu onOpenChange={(open) => open && handleOpen()}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Notifications">
          <Bell />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-80 rounded-lg"
      >
        <DropdownMenuLabel className="flex items-center justify-between text-sm font-medium">
          Notifications
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck />
              Mark all read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            {unreadCount === 0 ? "You're all caught up" : "No notifications yet"}
          </div>
        ) : (
          <ScrollArea className="max-h-80">
            {items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                className="flex cursor-pointer items-start gap-3 px-3 py-2.5"
                onSelect={() => handleSelect(item)}
              >
                <NotificationIcon type={item.type} unread={!item.readAt} />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm ${
                      item.readAt ? "text-muted-foreground" : "font-medium"
                    }`}
                  >
                    {notificationText(item)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="truncate">
                      {formatIssueKey(item.issueNumber)} · {item.issueTitle}
                    </span>
                    <span className="shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </p>
                </div>
                {!item.readAt && (
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                )}
              </DropdownMenuItem>
            ))}
          </ScrollArea>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function notificationText(item: NotificationItem): string {
  const actor = item.actorName ?? "Someone";
  switch (item.type) {
    case "assigned":
      return `${actor} assigned you to ${formatIssueKey(item.issueNumber)}`;
    case "mentioned":
      return `${actor} mentioned you in ${formatIssueKey(item.issueNumber)}`;
    case "status_changed": {
      const from = item.data?.from;
      const to = item.data?.to;
      return `${actor} moved ${formatIssueKey(item.issueNumber)} ${
        from && to
          ? `from ${statusLabel(from as IssueStatus)} to ${statusLabel(to as IssueStatus)}`
          : "to a new status"
      }`;
    }
    case "commented":
      return `${actor} commented on ${formatIssueKey(item.issueNumber)}`;
    default:
      return `${actor} updated ${formatIssueKey(item.issueNumber)}`;
  }
}

function NotificationIcon({
  type,
  unread,
}: {
  type: NotificationItem["type"];
  unread: boolean;
}) {
  return (
    <span
      className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${
        unread ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      }`}
    >
      {type === "assigned"
        ? "→"
        : type === "mentioned"
          ? "@"
          : type === "commented"
            ? "…"
            : "•"}
    </span>
  );
}