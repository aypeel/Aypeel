import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const hash = window.location.hash || location.hash;
    const m = /session_id=([^&]+)/.exec(hash);
    if (!m) {
      navigate("/login");
      return;
    }
    const sessionId = m[1];
    (async () => {
      try {
        await api.post("/auth/google/session", { session_id: sessionId });
        await refresh();
        window.history.replaceState(null, "", "/dashboard");
        navigate("/dashboard");
      } catch (e) {
        navigate("/login");
      }
    })();
  }, [navigate, location.hash, refresh]);

  return <div className="min-h-screen grid place-items-center text-[#5C6B61]">Signing you in…</div>;
}
