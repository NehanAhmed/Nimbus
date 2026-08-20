import { useMemo, type ComponentProps } from "react";
import { useLocation } from "react-router";
import {
  BarChart3,
  Home,
  LayoutGrid,
  Settings2,
  Tags,
  User,
} from "lucide-react";

import {
  NavMain,
  type NavGroup,
  type NavItem,
} from "./nav-main";
import { NavUser } from "./nav-user";
import { TeamSwitcher } from "./team-switcher";
import { ConnectionStatus } from "../features/realtime/connection-status";
import { useAuth } from "../features/auth/auth-context";
import { useActiveWorkspace } from "../features/workspaces/queries/use-active-workspace";
import {
  canAccessRole,
  isWorkspacePathActive,
} from "./nav-items";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";

export function AppSidebar({ ...props }: ComponentProps<typeof Sidebar>) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const activeWorkspace = useActiveWorkspace();

  const navGroups = useMemo<NavGroup[]>(() => {
    const generalItems: NavItem[] = [
      { title: "Home", url: "/", icon: Home, isActive: pathname === "/" },
      {
        title: "Profile",
        url: "/profile",
        icon: User,
        isActive: pathname === "/profile",
      },
    ];

    if (!activeWorkspace) {
      return [{ title: "General", items: generalItems }];
    }

    const base = `/workspaces/${activeWorkspace.slug}`;
    const role = activeWorkspace.role;
    const active = (url: string) =>
      isWorkspacePathActive(pathname, url, base);

    const workspaceItems: NavItem[] = [
      {
        title: "Plan",
        url: base,
        icon: LayoutGrid,
        items: [
          { title: "Board", url: base, isActive: active(base) },
          {
            title: "Calendar",
            url: `${base}/calendar`,
            isActive: active(`${base}/calendar`),
          },
        ],
        isActive: active(base) || active(`${base}/calendar`),
      },
      {
        title: "Organize",
        url: `${base}/labels`,
        icon: Tags,
        items: [
          {
            title: "Labels",
            url: `${base}/labels`,
            isActive: active(`${base}/labels`),
          },
          {
            title: "Templates",
            url: `${base}/templates`,
            isActive: active(`${base}/templates`),
          },
        ],
        isActive: active(`${base}/labels`) || active(`${base}/templates`),
      },
      {
        title: "Analytics",
        url: `${base}/analytics`,
        icon: BarChart3,
        isActive: active(`${base}/analytics`),
      },
      {
        title: "Manage",
        url: `${base}/members`,
        icon: Settings2,
        items: [
          {
            title: "Members",
            url: `${base}/members`,
            isActive: active(`${base}/members`),
          },
          ...(canAccessRole(role, "admin")
            ? [
                {
                  title: "Settings",
                  url: `${base}/settings`,
                  isActive: active(`${base}/settings`),
                },
              ]
            : []),
        ],
        isActive:
          active(`${base}/members`) || active(`${base}/settings`),
      },
    ];

    return [
      { title: "Workspace", items: workspaceItems },
      { title: "General", items: generalItems },
    ];
  }, [activeWorkspace, pathname]);

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain groups={navGroups} />
      </SidebarContent>
      {user && (
        <SidebarFooter>
          <ConnectionStatus />
          <NavUser
            user={{
              name: user.name,
              email: user.email,
              avatar: user.avatarUrl ?? undefined,
            }}
          />
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  );
}