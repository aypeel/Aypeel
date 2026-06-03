import { Link } from "react-router-dom";
import Header from "@/components/Header";
import AdSlot from "@/components/AdSlot";
import { Sparkles, ShieldCheck, ScanLine, CreditCard, ArrowRight } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />

      {/* Hero — bento marketing */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pt-16 md:pt-24 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-4">Recurring payments, finally tamed</div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-none font-semibold text-[#1A201C]" style={{fontFamily:'Manrope'}}>
              Find every <span className="text-[#D06D4D]">silent subscription</span> draining your card.
            </h1>
            <p className="mt-6 text-lg text-[#5C6B61] max-w-xl leading-relaxed">
              Upload a statement, watch Subbly's AI surface every recurring charge — then cancel, pause, or budget them in one calm dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup" className="btn-primary flex items-center gap-2" data-testid="hero-cta-signup">
                Start free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/premium" className="btn-secondary flex items-center gap-2" data-testid="hero-cta-premium">
                <Sparkles className="w-4 h-4" /> See Premium
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-2 text-sm text-[#5C6B61]">
              <ShieldCheck className="w-4 h-4 text-[#4A7C59]" />
              Your data is encrypted and never sold. <Link to="/terms" className="underline ml-1" data-testid="hero-terms-link">Read terms</Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="card-soft col-span-2 relative overflow-hidden">
              <img src="https://images.unsplash.com/photo-1528123778681-01e39b42808e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NDh8MHwxfHNlYXJjaHwyfHxzbWlsaW5nJTIwcGVyc29uJTIwbG9va2luZyUyMGF0JTIwcGhvbmUlMjBuYXR1cmFsJTIwbGlnaHR8ZW58MHx8fHwxNzgwNTE2MTE3fDA&ixlib=rb-4.1.0&q=85" alt="Calm finance" className="rounded-lg w-full h-56 object-cover" />
            </div>
            <div className="card-soft">
              <CreditCard className="w-5 h-5 text-[#D06D4D] mb-2" />
              <div className="text-2xl font-semibold" style={{fontFamily:'Manrope'}}>$127</div>
              <div className="text-xs text-[#5C6B61]">avg. monthly leak found</div>
            </div>
            <div className="card-soft">
              <ScanLine className="w-5 h-5 text-[#748C70] mb-2" />
              <div className="text-2xl font-semibold" style={{fontFamily:'Manrope'}}>3.4×</div>
              <div className="text-xs text-[#5C6B61]">more subs detected vs. memory</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features bento */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card-soft">
            <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-2">01 — Track</div>
            <h3 className="text-xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Every card, one place</h3>
            <p className="text-sm text-[#5C6B61]">Add subscriptions by hand or let the scanner find them. See monthly + yearly totals at a glance.</p>
          </div>
          <div className="card-soft">
            <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-2">02 — Scan</div>
            <h3 className="text-xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>AI statement scanner</h3>
            <p className="text-sm text-[#5C6B61]">Upload a PDF or CSV statement. We pinpoint recurring charges and offer to add them in one click.</p>
          </div>
          <div className="card-soft">
            <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-2">03 — Cancel</div>
            <h3 className="text-xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Pause or kill them</h3>
            <p className="text-sm text-[#5C6B61]">For every detected service, we link you to the right cancellation page. Mark paused or cancelled in one tap.</p>
          </div>
        </div>

        <div className="mt-10">
          <AdSlot size="banner" testid="landing-ad-banner" />
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-6 md:px-10 py-20 text-center">
        <h2 className="text-3xl md:text-4xl tracking-tight font-semibold" style={{fontFamily:'Manrope'}}>Stop paying for things you forgot you signed up for.</h2>
        <p className="mt-4 text-[#5C6B61] max-w-2xl mx-auto">Subbly is free for up to 5 subscriptions. Premium unlocks unlimited tracking, AI insights, and an ad‑free experience.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/signup" className="btn-primary" data-testid="cta-signup">Get started — it's free</Link>
        </div>
      </section>

      <footer className="border-t border-[#E5E7EB] py-8 mt-10">
        <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-wrap items-center justify-between gap-4 text-sm text-[#5C6B61]">
          <span>© {new Date().getFullYear()} Subbly. Made calmly.</span>
          <div className="flex gap-5">
            <Link to="/terms" data-testid="footer-terms">Terms & Privacy</Link>
            <Link to="/donate" data-testid="footer-donate">Donate</Link>
            <Link to="/premium" data-testid="footer-premium">Premium</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
