import { useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();
  const handled = useRef(false);

  const exchange = useCallback(async (sessionId) => {
    try {
      await api.post("/auth/google/session", { session_id: sessionId });
      await refresh();
      window.history.replaceState(null, "", "/dashboard");
      navigate("/dashboard");
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("[auth-callback] exchange failed:", error);
      }
      navigate("/login");
    }
  }, [navigate, refresh]);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const hash = window.location.hash || location.hash;
    const m = /session_id=([^&]+)/.exec(hash);
    if (!m) {
      navigate("/login");
      return;
    }
    exchange(m[1]);
  }, [navigate, location.hash, exchange]);

  return <div className="min-h-screen grid place-items-center text-[#5C6B61]">Signing you in…</div>;
}
