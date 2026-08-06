import type { ComponentProps } from "react";
import {
  Bug,
  LayoutDashboard,
  ListTodo,
  Milestone,
  Rocket,
  Settings2,
  Tag,
  UserRound,
} from "lucide-react";

import { NavMain } from "./nav-main";
import { NavProjects } from "./nav-projects";
import { NavUser } from "./nav-user";
import { TeamSwitcher } from "./team-switcher";
import { useAuth } from "../features/auth/auth-context";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";

// Placeholder data. Boards wire to the workspaces API when available.
const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
      isActive: true,
    },
    {
      title: "Profile",
      url: "/profile",
      icon: UserRound,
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
  const { user } = useAuth();

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.boards} />
      </SidebarContent>
      {user && (
        <SidebarFooter>
          <NavUser user={{ name: user.name, email: user.email }} />
        </SidebarFooter>
      )}
      <SidebarRail />
    </Sidebar>
  );
}
