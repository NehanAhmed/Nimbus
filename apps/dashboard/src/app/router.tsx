import { createBrowserRouter } from "react-router";
import { RequireAuth, PublicOnly } from "../components/auth/route-guards";
import { DashboardLayout } from "../components/layout/dashboard-layout";
import { LoginPage } from "../pages/auth/login-page";
import { RegisterPage } from "../pages/auth/register-page";
import { DashboardPage } from "../pages/dashboard/dashboard-page";
import { ProfilePage } from "../pages/profile/profile-page";
import { NewWorkspacePage } from "../pages/workspaces/new-workspace-page";
import { WorkspaceDetailPage } from "../pages/workspaces/workspace-detail-page";
import { WorkspaceSettingsPage } from "../pages/workspaces/workspace-settings-page";
import { NotFoundPage } from "../pages/not-found-page";

export const router = createBrowserRouter([
  {
    path: "/auth/login",
    element: (
      <PublicOnly>
        <LoginPage />
      </PublicOnly>
    ),
  },
  {
    path: "/auth/register",
    element: (
      <PublicOnly>
        <RegisterPage />
      </PublicOnly>
    ),
  },
  {
    path: "/",
    element: (
      <RequireAuth>
        <DashboardLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/workspaces/new", element: <NewWorkspacePage /> },
      {
        path: "/workspaces/:workspaceSlug",
        element: <WorkspaceDetailPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/settings",
        element: <WorkspaceSettingsPage />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
