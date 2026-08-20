import { createBrowserRouter } from "react-router";
import { RequireAuth, PublicOnly } from "../components/auth/route-guards";
import { DashboardLayout } from "../components/layout/dashboard-layout";
import { LoginPage } from "../pages/auth/login-page";
import { RegisterPage } from "../pages/auth/register-page";
import { VerifyEmailPage } from "../pages/auth/verify-email-page";
import { ForgotPasswordPage } from "../pages/auth/forgot-password-page";
import { ResetPasswordPage } from "../pages/auth/reset-password-page";
import { ProfilePage } from "../pages/profile/profile-page";
import { JoinPage } from "../pages/join/join-page";
import { AcceptInvitePage } from "../pages/accept-invite/accept-invite-page";
import { NewWorkspacePage } from "../pages/workspaces/new-workspace-page";
import { LabelsPage } from "../pages/labels/labels-page";
import { TemplatesPage } from "../pages/templates/templates-page";
import { WorkspaceBoardPage } from "../pages/board/board-page";
import { CalendarPage } from "../pages/board/calendar-page";
import { IssueDetailPage } from "../pages/issues/issue-detail-page";
import { WorkspaceMembersPage } from "../pages/workspaces/workspace-members-page";
import { WorkspaceSettingsPage } from "../pages/workspaces/workspace-settings-page";
import { AnalyticsPage } from "../pages/analytics/analytics-page";
import { WorkspaceRedirect } from "../pages/workspaces/workspace-redirect";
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
    // Public (not wrapped in PublicOnly): a freshly registered user is signed
    // in but unverified — the guard would bounce them away from the link.
    path: "/auth/verify-email",
    element: <VerifyEmailPage />,
  },
  {
    path: "/auth/forgot-password",
    element: (
      <PublicOnly>
        <ForgotPasswordPage />
      </PublicOnly>
    ),
  },
  {
    // Public (not wrapped in PublicOnly): reset links are valid in any auth
    // state, and the API clears cookies on success regardless.
    path: "/auth/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/join",
    element: (
      <RequireAuth>
        <JoinPage />
      </RequireAuth>
    ),
  },
  {
    // Public (not wrapped in PublicOnly): the invitee is not signed in yet,
    // and accepting the invite establishes a brand-new session for them.
    path: "/accept-invite",
    element: <AcceptInvitePage />,
  },
  {
    path: "/",
    element: (
      <RequireAuth>
        <DashboardLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <WorkspaceRedirect /> },
      { path: "/profile", element: <ProfilePage /> },
      { path: "/workspaces/new", element: <NewWorkspacePage /> },
      {
        path: "/workspaces/:workspaceSlug",
        element: <WorkspaceBoardPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/calendar",
        element: <CalendarPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/issues/:issueId",
        element: <IssueDetailPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/members",
        element: <WorkspaceMembersPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/labels",
        element: <LabelsPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/templates",
        element: <TemplatesPage />,
      },
      {
        path: "/workspaces/:workspaceSlug/analytics",
        element: <AnalyticsPage />,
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
