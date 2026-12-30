import { useState, useCallback } from "react";
import { AuthContext } from "./authContext";
import { isOtherAccount, setTabUser } from "../services/api";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    try {
      const parsed = stored ? JSON.parse(stored) : null;
      setTabUser(parsed);
      return parsed;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const login = useCallback((authResponse) => {
    const userData = {
      id: authResponse.userId,
      firstName: authResponse.firstName,
      lastName: authResponse.lastName,
      roles: authResponse.roles,
    };

    localStorage.setItem("token", authResponse.token);
    localStorage.setItem("user", JSON.stringify(userData));

    setTabUser(userData);
    setToken(authResponse.token);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    // Another account may have signed in from a second tab: that session is not ours to end.
    if (!isOtherAccount(localStorage.getItem("token"))) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    setTabUser(null);
    setToken(null);
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (role) => {
      return user?.roles?.includes(`ROLE_${role}`) ?? false;
    },
    [user],
  );

  return <AuthContext.Provider value={{ user, token, login, logout, hasRole }}>{children}</AuthContext.Provider>;
}
