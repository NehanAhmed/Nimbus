import { createBrowserRouter } from "react-router";
import { DashboardLayout } from "../components/layout/dashboard-layout";
import { DashboardPage } from "../pages/dashboard/dashboard-page";
import { NotFoundPage } from "../pages/not-found-page";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <DashboardLayout />,
    children: [{ index: true, element: <DashboardPage /> }],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
