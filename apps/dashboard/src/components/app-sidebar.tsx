import type { ComponentProps } from "react";
import {
  Bug,
  Cloud,
  Code,
  LayoutDashboard,
  ListTodo,
  Milestone,
  Palette,
  Rocket,
  Settings2,
  Tag,
} from "lucide-react";

import { NavMain } from "./nav-main";
import { NavProjects } from "./nav-projects";
import { NavUser } from "./nav-user";
import { TeamSwitcher } from "./team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";

// Placeholder data. Wire this to the auth/workspaces API when available.
const data = {
  user: {
    name: "Alex Morgan",
    email: "alex@nimbus.app",
    initials: "AM",
  },
  teams: [
    {
      name: "Nimbus",
      logo: Cloud,
      plan: "Team",
    },
    {
      name: "Design Studio",
      logo: Palette,
      plan: "Workspace",
    },
    {
      name: "Engineering",
      logo: Code,
      plan: "Workspace",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
      isActive: true,
    },
    {
      title: "Issues",
      url: "/issues",
      icon: ListTodo,
    },
    {
      title: "Labels",
      url: "/labels",
      icon: Tag,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings2,
    },
  ],
  boards: [
    {
      name: "Product Launch",
      url: "/boards/product-launch",
      icon: Rocket,
    },
    {
      name: "Bug Triage",
      url: "/boards/bug-triage",
      icon: Bug,
    },
    {
      name: "Roadmap",
      url: "/boards/roadmap",
      icon: Milestone,
    },
  ],
};

export function AppSidebar({ ...props }: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.boards} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
