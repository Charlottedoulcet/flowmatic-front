import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

// Home of an authenticated user: admin-only accounts have no dashboard, they go to /employees
// (same rule as LoginPage).
export default function HomeRedirect() {
  const { hasRole } = useAuth();
  return <Navigate to={hasRole("EMPLOYEE") ? "/dashboard" : "/employees"} replace />;
}
