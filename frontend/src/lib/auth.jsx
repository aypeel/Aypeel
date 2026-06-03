import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import api from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        // 401 on first load is expected for guests; only log non-401 issues
        if (error?.response?.status !== 401) {
          console.error("[auth] refresh failed:", error);
        }
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // If returning from Emergent OAuth, let AuthCallback handle it
    if (window.location.hash?.includes("session_id=")) {
      setLoading(false);
      return;
    }
    refresh();
  }, [refresh]);

  const loginWithUser = useCallback((userData) => {
    // Auth token is set by the server as an httpOnly cookie; we just store the user.
    setUser(userData);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[auth] logout failed:", error);
      }
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, refresh, loginWithUser, logout }),
    [user, loading, refresh, loginWithUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
