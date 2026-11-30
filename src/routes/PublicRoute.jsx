import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

// Login/register are for visitors: an authenticated user lands on their home page
// (same rule as LoginPage: admin-only accounts have no dashboard, they go to /employees).
export default function PublicRoute({ children }) {
  const { token, hasRole } = useAuth();
  if (token) return <Navigate to={hasRole("EMPLOYEE") ? "/dashboard" : "/employees"} replace />;
  return children;
}
