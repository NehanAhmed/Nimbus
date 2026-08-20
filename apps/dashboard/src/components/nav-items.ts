import type { LucideIcon } from "lucide-react";
import type { WorkspaceRole } from "@nimbus/types/constants.js";

/**
 * One row in the sidebar. A row with `items` renders as an expand-in-place
 * collapsible parent (`SidebarMenuSub`); otherwise it is a plain link.
 */
export interface SidebarNavItem {
  title: string;
  /** Only used as the parent's link target / collapsed-state tooltip. */
  url: string;
  icon?: LucideIcon;
  /** Render only when the signed-in user's role is at least this. */
  minRole?: WorkspaceRole;
  /** True when this row (or one of its sub-rows) targets the current route. */
  isActive?: boolean;
  items?: SidebarNavSubItem[];
}

export interface SidebarNavSubItem {
  title: string;
  url: string;
  isActive?: boolean;
}

/** A labelled section of the sidebar. */
export interface SidebarNavGroup {
  title: string;
  items: SidebarNavItem[];
}

const ROLE_WEIGHTS: Record<WorkspaceRole, number> = {
  member: 1,
  admin: 2,
  owner: 3,
};

/** Whether `role` satisfies the item's `minRole` gate (owner > admin > member). */
export function canAccessRole(
  role: WorkspaceRole | undefined,
  minRole: WorkspaceRole | undefined,
): boolean {
  if (!minRole) return true;
  if (!role) return false;
  return ROLE_WEIGHTS[role] >= ROLE_WEIGHTS[minRole];
}

/**
 * Returns the active flag for a sub-route of a workspace. The workspace home
 * (board) also stays active while an issue detail is open; every other page
 * matches its own exact path or a deeper sub-route.
 */
export function isWorkspacePathActive(
  pathname: string,
  url: string,
  base: string,
): boolean {
  if (url === base) {
    if (pathname === base) return true;
    return /^\/workspaces\/[^/]+\/issues\//.test(pathname);
  }
  return pathname === url || pathname.startsWith(`${url}/`);
}