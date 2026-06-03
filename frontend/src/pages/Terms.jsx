import Header from "@/components/Header";

export default function Terms() {
  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <Header />
      <main className="max-w-3xl mx-auto px-6 md:px-10 py-12">
        <div className="text-xs uppercase tracking-[0.2em] text-[#748C70] mb-2">Legal</div>
        <h1 className="text-4xl md:text-5xl font-semibold mb-3" style={{fontFamily:'Manrope'}}>Terms of Service & Privacy</h1>
        <p className="text-[#5C6B61] mb-10">Last updated: {new Date().toLocaleDateString()}</p>

        <div className="prose prose-sm max-w-none text-[#1A201C] space-y-8">

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Our promise on privacy</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              Your financial information is yours. We will never sell, rent, share, or expose your personal data, subscription list,
              uploaded statements, card details, or email address to any third party — not for marketing, not for analytics, not for any reason.
              The only third parties who briefly touch your data are:
            </p>
            <ul className="list-disc pl-6 mt-3 text-[#5C6B61] space-y-1">
              <li><strong>Stripe</strong> — to process your donation or Premium payment. We never see your full card number.</li>
              <li><strong>Google</strong> — only if you choose "Sign in with Google" (we receive your email + name only).</li>
              <li><strong>Our AI provider</strong> — when you choose to upload a statement, its contents are sent for parsing and then deleted from temporary storage. No statement is retained on our servers after the scan.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>What we store</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              We store only the data you explicitly add: subscription names, amounts, billing cycles, optional notes, and (if you provide them) the last 4 digits of a card so you can tell cards apart.
              We never store full card numbers, CVVs, bank account numbers, or login credentials to your bank.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Bank statement uploads</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              When you upload a statement, the file is processed in a temporary location, parsed by AI to detect recurring payments, and then deleted. The detected payments are only saved if you click "Import all".
              We strongly recommend you redact your account number before uploading — only transaction descriptions and amounts are needed.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Cancel anytime</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              You can delete your account and all associated data from your profile. Premium plans can be cancelled at any time from your Stripe customer portal or by contacting support; you keep Premium until the end of your billing period.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Ads</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              Free users may see ads. Ad providers receive only aggregated, anonymous information (e.g. country, browser). They never receive your subscription data or financial information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Disclaimer</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              Subbly is a tool to help you organise your subscriptions. We can't cancel subscriptions with merchants on your behalf — when you tap "cancel" inside Subbly, we update our records and link you to the merchant's official cancellation page. The actual cancellation must be completed on the merchant's site.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-2" style={{fontFamily:'Manrope'}}>Contact</h2>
            <p className="text-[#5C6B61] leading-relaxed">
              Questions, requests, or data deletion: contact us through the email associated with your account.
            </p>
          </section>

        </div>
      </main>
    </div>
  );
}
