# Subbly — Subscription Tracker (PRD)

## Original Problem Statement
> create a fully functional app that can track peoples subscriptions on the card they provide and can scan their bank statements and can pinpoint reccuring payments and allow them to cancle them or pause them. i also want a donation page on it and i will upload my own donatable thing into it when you tell me to. i want a terms of services that explains how any info they provide will not be exposed to anyone and i want a way to put adds into it to make money and i want you to mAKE A SUBSCRIPTION OPTION THAT TRACKS THEM BETTER

## User Personas
- **Personal finance user** — wants to find hidden recurring charges and reduce monthly spend.
- **Donor / supporter** — wants to support the project via Stripe / PayPal / Cash App.
- **Premium subscriber** — pays $4.99/month for unlimited tracking + AI insights + ad-free.

## Core Requirements (static)
1. Track subscriptions per user with amount, billing cycle, status (active/paused/cancelled).
2. AI-scan bank statements (PDF/CSV) to detect recurring payments.
3. Cancel/Pause flow + cancellation link library for common services.
4. Donation page: Stripe one-time, PayPal link, Cash App $cashtag.
5. Premium tier via Stripe ($4.99/mo) unlocking unlimited subs + ad-free.
6. Terms of Service / Privacy page.
7. Ad slot placeholders for free users (AdSense-ready).
8. Auth: email/password (JWT) + Emergent-managed Google login.

## What's been implemented (2026-02 — v1)
- Email/password auth (bcrypt + JWT) and Emergent Google session exchange.
- Subscription CRUD + bulk-add, status transitions, summary endpoint.
- Free-plan limit (5 subscriptions).
- AI bank statement scan via Gemini 2.5 Flash (PDF/CSV/TXT).
- Stripe checkout for donations (variable amount) and Premium (server-priced).
- Stripe webhook + polling for payment confirmation; activates premium for 30 days.
- Donation config endpoint (PayPal link + Cash App tag + Stripe).
- Landing, Login, Signup, AuthCallback, Dashboard, Donate, DonateSuccess, Premium, PremiumSuccess, Terms pages.
- Ad slot component (placeholder, AdSense-ready).
- Organic & Earthy theme, Manrope + Figtree fonts, all interactive elements have data-testid.

## Backlog
### P0 — must do before launch
- Owner needs to set real `DONATION_PAYPAL_LINK` and `DONATION_CASHAPP_TAG` in backend `.env`.
- Rotate `JWT_SECRET` to a random value in production.
- Wire actual AdSense (or Carbon) ad code into the `AdSlot` component.
- Replace test Stripe key with live key in prod.

### P1 — likely next
- Add account settings page (delete account, change password, view Stripe portal link).
- Email reminders before next-charge dates (Resend / SendGrid).
- Cancellation link library expansion + search.
- Spending by category chart (recharts).

### P2 — nice to have
- Browser extension / mobile companion.
- Shared household plan.
- Multi-currency conversion.
