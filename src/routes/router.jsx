import { createBrowserRouter } from "react-router-dom";
import Root from "./Root";
import ProtectedRoute from "./ProtectedRoute";
import ProtectedLayout from "./ProtectedLayout";
import HomeRedirect from "./HomeRedirect";
import PublicRoute from "./PublicRoute";
import RoleRoute from "./RoleRoute";
import DashboardRoute from "./DashboardRoute";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import DashboardPage from "../pages/DashboardPage";
import QuoteCreatePage from "../pages/QuoteCreatePage";
import QuoteEditPage from "../pages/QuoteEditPage";
import QuotePreviewPage from "../pages/QuotePreviewPage";
import SettingsPage from "../pages/SettingsPage";
import EmployeesPage from "../pages/EmployeesPage";
import PublicQuotePage from "../pages/PublicQuotePage";
import NotFoundPage from "../pages/NotFoundPage";

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: "/login", element: <PublicRoute><LoginPage /></PublicRoute> },
      { path: "/register", element: <PublicRoute><RegisterPage /></PublicRoute> },

      {
        element: (
          <ProtectedRoute>
            <ProtectedLayout />
          </ProtectedRoute>
        ),
        children: [
          { path: "/dashboard", element: <DashboardRoute><DashboardPage /></DashboardRoute> },
          {
            path: "/quotes/new",
            element: (
              <RoleRoute role="EMPLOYEE">
                <QuoteCreatePage />
              </RoleRoute>
            ),
          },
          {
            path: "/quotes/:id/edit",
            element: (
              <RoleRoute role="EMPLOYEE">
                <QuoteEditPage />
              </RoleRoute>
            ),
          },
          {
            path: "/settings",
            element: (
              <RoleRoute role="ADMIN">
                <SettingsPage />
              </RoleRoute>
            ),
          },
          {
            path: "/employees",
            element: (
              <RoleRoute role="ADMIN">
                <EmployeesPage />
              </RoleRoute>
            ),
          },
        ],
      },

      {
        path: "/quotes/:id/preview",
        element: (
          <ProtectedRoute>
            <QuotePreviewPage />
          </ProtectedRoute>
        ),
      },

      // Public share link: deliberately outside every auth guard and layout (no navbar, no session needed).
      { path: "/p/:token", element: <PublicQuotePage /> },

      { path: "/", element: <ProtectedRoute><HomeRedirect /></ProtectedRoute> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
