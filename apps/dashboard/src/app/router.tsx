import { createBrowserRouter } from "react-router";
import { RequireAuth, PublicOnly } from "../components/auth/route-guards";
import { DashboardLayout } from "../components/layout/dashboard-layout";
import { LoginPage } from "../pages/auth/login-page";
import { RegisterPage } from "../pages/auth/register-page";
import { DashboardPage } from "../pages/dashboard/dashboard-page";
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
    children: [{ index: true, element: <DashboardPage /> }],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
