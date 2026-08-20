import type { ComponentProps } from "react";
import { useLocation } from "react-router";
import { CalendarDays, FileStack, FolderKanban, Tag, Users, BarChart3 } from "lucide-react";

import { NavMain, type NavItem } from "./nav-main";
import { NavUser } from "./nav-user";
import { TeamSwitcher } from "./team-switcher";
import { ConnectionStatus } from "../features/realtime/connection-status";
import { useAuth } from "../features/auth/auth-context";
import { useActiveWorkspace } from "../features/workspaces/queries/use-active-workspace";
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

  const navMain: NavItem[] = [];

  if (activeWorkspace) {
    const base = `/workspaces/${activeWorkspace.slug}`;
    navMain.push({
      title: "Board",
      url: base,
      icon: FolderKanban,
      isActive: pathname === base,
    });
    navMain.push({
      title: "Calendar",
      url: `${base}/calendar`,
      icon: CalendarDays,
      isActive: pathname === `${base}/calendar`,
    });
    navMain.push({
      title: "Labels",
      url: `${base}/labels`,
      icon: Tag,
      isActive: pathname === `${base}/labels`,
    });
    navMain.push({
      title: "Templates",
      url: `${base}/templates`,
      icon: FileStack,
      isActive: pathname === `${base}/templates`,
    });
    navMain.push({
      title: "Analytics",
      url: `${base}/analytics`,
      icon: BarChart3,
      isActive: pathname === `${base}/analytics`,
    });
    navMain.push({
      title: "Members",
      url: `${base}/members`,
      icon: Users,
      isActive: pathname === `${base}/members`,
    });
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        {navMain.length > 0 && <NavMain items={navMain} />}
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
