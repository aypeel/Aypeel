import { useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Header from "@/components/Header";
import api from "@/lib/api";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function DonateSuccess() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState("checking");
  const [tx, setTx] = useState(null);
  const attempts = useRef(0);

  const poll = useCallback(async (sid) => {
    try {
      const { data } = await api.get(`/payments/status/${sid}`);
      setTx(data);
      if (data.payment_status === "paid") { setStatus("paid"); return; }
      if (data.status === "expired") { setStatus("expired"); return; }
      if (attempts.current++ < 7) setTimeout(() => poll(sid), 2000);
      else setStatus("timeout");
    } catch {
      setStatus("error");
    }
  }, []);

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
          <h1 className="mt-4 text-3xl font-semibold" style={{fontFamily:'Manrope'}}>Confirming payment…</h1>
        </>)}
        {status === "paid" && (<>
          <CheckCircle2 className="w-12 h-12 text-[#4A7C59] mx-auto" data-testid="donate-success-icon" />
          <h1 className="mt-4 text-3xl font-semibold" style={{fontFamily:'Manrope'}}>Thank you! 🌿</h1>
          <p className="mt-3 text-[#5C6B61]">Your contribution of ${(tx?.amount || 0).toFixed?.(2) || tx?.amount} helps keep Subbly running.</p>
          <Link to="/" className="btn-primary mt-6 inline-block" data-testid="donate-success-home">Back home</Link>
        </>)}
        {(status === "error" || status === "expired" || status === "timeout") && (<>
          <XCircle className="w-12 h-12 text-[#D9534F] mx-auto" />
          <h1 className="mt-4 text-3xl font-semibold" style={{fontFamily:'Manrope'}}>Couldn't confirm</h1>
          <p className="mt-3 text-[#5C6B61]">If you were charged we'll process it shortly. Otherwise please try again.</p>
          <Link to="/donate" className="btn-primary mt-6 inline-block">Back to donate</Link>
        </>)}
      </main>
    </div>
  );
}
