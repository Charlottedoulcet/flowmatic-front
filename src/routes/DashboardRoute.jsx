import { useAuth } from "../context/useAuth";
import HomeRedirect from "./HomeRedirect";

// Admin-only accounts cannot use the dashboard. Only they are redirected: a RoleRoute here would
// loop for an account with no role, since RoleRoute itself redirects to /dashboard.
export default function DashboardRoute({ children }) {
  const { hasRole } = useAuth();
  return hasRole("ADMIN") && !hasRole("EMPLOYEE") ? <HomeRedirect /> : children;
}
