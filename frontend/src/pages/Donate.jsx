import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import Header from "@/components/Header";
import api from "@/lib/api";
import { Heart, ExternalLink } from "lucide-react";

const PRESETS = [3, 5, 10, 25, 50];
const DEFAULT_AMOUNT = 5;

export default function Donate() {
  const [amount, setAmount] = useState(DEFAULT_AMOUNT);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search] = useSearchParams();
  const navigate = useNavigate();

  const loadConfig = useCallback(async () => {
    try {
      const { data } = await api.get("/donate/config");
      setCfg(data);
    } catch (error) {
      if (process.env.NODE_ENV !== "production") console.error("[donate] config:", error);
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  const final = parseFloat(custom) > 0 ? parseFloat(custom) : amount;

  const onDonate = async () => {
    if (!(final > 0)) return toast.error("Enter an amount");
    setBusy(true);
    try {
      const { data } = await api.post("/donate/checkout", {
        amount: final, origin_url: window.location.origin, name, message,
      });
      window.location.href = data.url;
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not start checkout");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />
      <main className="max-w-3xl mx-auto px-6 md:px-10 py-12">
        <div className="text-center mb-10">
          <Heart className="w-10 h-10 text-[#D06D4D] mx-auto" />
          <h1 className="mt-3 text-3xl md:text-5xl font-semibold tracking-tight" style={{fontFamily:'Manrope'}}>Support Subbly</h1>
          <p className="mt-3 text-[#5C6B61] max-w-xl mx-auto">
            Subbly is built and maintained independently. Donations cover hosting, AI scanning, and keep the free plan free.
          </p>
        </div>

        <div className="card-soft" data-testid="donate-card">
          <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-3">Pick an amount</div>
          <div className="flex flex-wrap gap-2 mb-4">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => { setAmount(p); setCustom(""); }}
                className={`px-5 py-2 rounded-full border transition-colors ${
                  amount === p && !custom
                    ? "bg-[#D06D4D] text-white border-[#D06D4D]"
                    : "bg-white text-[#1A201C] border-[#E5E7EB] hover:bg-[#F5EFE5]"
                }`}
                data-testid={`donate-amount-${p}`}
              >
                ${p}
              </button>
            ))}
            <input
              type="number" min="1" step="0.01" placeholder="Custom $"
              value={custom} onChange={(e) => setCustom(e.target.value)}
              className="dash-input max-w-[140px]" data-testid="donate-amount-custom"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} className="dash-input" data-testid="donate-name-input" />
            <input placeholder="Message (optional)" value={message} onChange={(e) => setMessage(e.target.value)} className="dash-input" data-testid="donate-message-input" />
          </div>

          <button onClick={onDonate} disabled={busy} className="btn-primary w-full mt-5 flex items-center justify-center gap-2" data-testid="donate-stripe-btn">
            <Heart className="w-4 h-4" />
            {busy ? "Redirecting…" : `Donate $${final.toFixed ? final.toFixed(2) : final} with card`}
          </button>

          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-[#5C6B61]">
            <div className="flex-1 h-px bg-[#E5E7EB]" /> or <div className="flex-1 h-px bg-[#E5E7EB]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cfg?.paypal_link && (
              <a href={cfg.paypal_link} target="_blank" rel="noreferrer" className="border border-[#E5E7EB] bg-white hover:bg-[#F5EFE5] rounded-full px-5 py-3 flex items-center justify-center gap-2 transition-colors" data-testid="donate-paypal-btn">
                <span className="font-semibold text-[#003087]">Pay</span><span className="font-semibold text-[#009cde]">Pal</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#5C6B61]" />
              </a>
            )}
            {cfg?.cashapp_tag && (
              <a href={`https://cash.app/${cfg.cashapp_tag.replace(/^\$/, "$")}`} target="_blank" rel="noreferrer" className="bg-[#00D54B] hover:bg-[#00b53e] text-white rounded-full px-5 py-3 flex items-center justify-center gap-2 font-semibold transition-colors" data-testid="donate-cashapp-btn">
                Cash App {cfg.cashapp_tag}
              </a>
            )}
          </div>

          <p className="text-xs text-[#5C6B61] mt-5 text-center">
            Payments processed securely. No card data ever touches our servers.
          </p>
        </div>

        <p className="mt-8 text-sm text-[#5C6B61] text-center">
          Looking for the receipt page? <button onClick={() => navigate("/")} className="underline" data-testid="donate-back-link">Back home</button>
        </p>
      </main>
    </div>
  );
}
