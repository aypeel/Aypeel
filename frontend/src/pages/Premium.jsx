import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Header from "@/components/Header";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Sparkles, Check } from "lucide-react";

const FREE_FEATURES = [
  "Track up to 5 subscriptions",
  "1 statement scan / month",
  "Manual cancel / pause",
  "Basic dashboard",
];
const PREMIUM_FEATURES = [
  "Unlimited subscriptions",
  "Unlimited AI statement scans",
  "Cancellation link library",
  "Spending forecasts & insights",
  "Ad-free experience",
  "Priority support",
];

export default function Premium() {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const upgrade = async () => {
    if (!user) { toast.info("Sign in first"); navigate("/login"); return; }
    setBusy(true);
    try {
      const { data } = await api.post("/premium/checkout", { origin_url: window.location.origin });
      window.location.href = data.url;
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Checkout failed");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />
      <main className="max-w-5xl mx-auto px-6 md:px-10 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F5EFE5] text-[#D06D4D] text-xs uppercase tracking-[0.2em] mb-4">
            <Sparkles className="w-3.5 h-3.5" /> Premium
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight" style={{fontFamily:'Manrope'}}>Track smarter, save more.</h1>
          <p className="mt-3 text-[#5C6B61] max-w-xl mx-auto">Power tools for people serious about killing subscription leak.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card-soft" data-testid="plan-free">
            <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-2">Free</div>
            <div className="flex items-baseline gap-1 mb-5">
              <span className="text-4xl font-semibold" style={{fontFamily:'Manrope'}}>$0</span>
              <span className="text-[#5C6B61] text-sm">/forever</span>
            </div>
            <ul className="space-y-3">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-[#748C70] mt-0.5 flex-shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <button onClick={() => navigate("/dashboard")} className="btn-secondary w-full mt-6" data-testid="plan-free-cta">Current plan</button>
          </div>

          <div className="card-soft border-[#D06D4D] ring-2 ring-[#D06D4D]/30" data-testid="plan-premium">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs uppercase tracking-[0.2em] text-[#D06D4D]">Premium</div>
              <div className="text-xs px-2.5 py-1 rounded-full bg-[#D06D4D] text-white">Recommended</div>
            </div>
            <div className="flex items-baseline gap-1 mb-5">
              <span className="text-4xl font-semibold" style={{fontFamily:'Manrope'}}>$4.99</span>
              <span className="text-[#5C6B61] text-sm">/month</span>
            </div>
            <ul className="space-y-3">
              {PREMIUM_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-[#D06D4D] mt-0.5 flex-shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {user?.is_premium ? (
              <div className="mt-6 text-center py-3 rounded-full bg-[#E8F0E9] text-[#4A7C59] font-medium" data-testid="plan-premium-active">You're Premium ✨</div>
            ) : (
              <button onClick={upgrade} disabled={busy} className="btn-primary w-full mt-6" data-testid="plan-premium-cta">
                {busy ? "Redirecting…" : "Upgrade now"}
              </button>
            )}
          </div>
        </div>

        <p className="text-xs text-[#5C6B61] text-center mt-8 max-w-md mx-auto">
          Cancel any time from your dashboard. We never store full card numbers — payments are processed by Stripe.
        </p>
      </main>
    </div>
  );
}
