import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Header from "@/components/Header";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/register", { email, password, name });
      await loginWithToken(data.token, data.user);
      toast.success("Account created");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Signup failed");
    } finally {
      setBusy(false);
    }
  };

  const googleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header minimal />
      <div className="max-w-md mx-auto px-6 py-16">
        <h1 className="text-3xl md:text-4xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Create your account</h1>
        <p className="text-[#5C6B61] mb-8">Free forever for up to 5 subscriptions.</p>

        <button onClick={googleLogin} className="w-full border border-[#E5E7EB] rounded-full px-5 py-3 bg-white hover:bg-[#F5EFE5] transition-colors flex items-center justify-center gap-2" data-testid="signup-google-btn">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
          Sign up with Google
        </button>

        <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-[#5C6B61]">
          <div className="flex-1 h-px bg-[#E5E7EB]" /> or <div className="flex-1 h-px bg-[#E5E7EB]" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="dash-input mt-1" data-testid="signup-name-input" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="dash-input mt-1" data-testid="signup-email-input" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-[0.2em] text-[#5C6B61]">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="dash-input mt-1" data-testid="signup-password-input" />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full" data-testid="signup-submit-btn">
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#5C6B61] text-center">
          Already have an account? <Link to="/login" className="text-[#D06D4D] hover:underline" data-testid="signup-login-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
