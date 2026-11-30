import { useAuth } from "../context/useAuth";
import HomeRedirect from "./HomeRedirect";

// Login/register are for visitors: an authenticated user is sent to their home page.
export default function PublicRoute({ children }) {
  const { token } = useAuth();
  return token ? <HomeRedirect /> : children;
}
