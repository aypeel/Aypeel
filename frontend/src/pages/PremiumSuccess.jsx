import { useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Header from "@/components/Header";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Loader2, XCircle, Sparkles } from "lucide-react";

export default function PremiumSuccess() {
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const [status, setStatus] = useState("checking");
  const attempts = useRef(0);

  const poll = useCallback(async (sid) => {
    try {
      const { data } = await api.get(`/payments/status/${sid}`);
      if (data.payment_status === "paid") { setStatus("paid"); refresh(); return; }
      if (data.status === "expired") { setStatus("expired"); return; }
      if (attempts.current++ < 7) setTimeout(() => poll(sid), 2000);
      else setStatus("timeout");
    } catch { setStatus("error"); }
  }, [refresh]);

  useEffect(() => {
    const sid = params.get("session_id");
    if (!sid) { setStatus("error"); return; }
    poll(sid);
  }, [params, poll]);

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />
      <main className="max-w-xl mx-auto px-6 py-20 text-center">
        {status === "checking" && (<>
          <Loader2 className="w-10 h-10 animate-spin text-[#D06D4D] mx-auto" />
          <h1 className="mt-4 text-3xl font-semibold" style={{fontFamily:'Manrope'}}>Activating Premium…</h1>
        </>)}
        {status === "paid" && (<>
          <div className="inline-flex p-3 rounded-full bg-[#F5EFE5]"><Sparkles className="w-10 h-10 text-[#D06D4D]" /></div>
          <h1 className="mt-4 text-3xl font-semibold" style={{fontFamily:'Manrope'}} data-testid="premium-success-title">You're Premium! ✨</h1>
          <p className="mt-3 text-[#5C6B61]">Unlimited tracking + AI scans are unlocked.</p>
          <Link to="/dashboard" className="btn-primary mt-6 inline-block" data-testid="premium-success-cta">Go to dashboard</Link>
        </>)}
        {(status === "error" || status === "expired" || status === "timeout") && (<>
          <XCircle className="w-12 h-12 text-[#D9534F] mx-auto" />
          <h1 className="mt-4 text-3xl font-semibold" style={{fontFamily:'Manrope'}}>Couldn't confirm</h1>
          <p className="mt-3 text-[#5C6B61]">If you were charged Premium will activate shortly.</p>
          <Link to="/premium" className="btn-primary mt-6 inline-block">Back</Link>
        </>)}
      </main>
    </div>
  );
}
