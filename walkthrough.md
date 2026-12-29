# Security Summary

GharCare has been upgraded with end-to-end security hardening and multi-region privacy compliance safeguards covering India's DPDP Act, EU GDPR, and US COPPA/CCPA.

## Key Safeguards Implemented

1. **Server-Side Authentication, Ownership & Input Validation (`server.ts`)**
   - All protected API routes (`/api/extract-summary`, `/api/translate-plan`, `/api/speak-text`, `/api/parental-consent/request`, `/api/parental-consent/verify`) verify Firebase ID tokens against Google's SecureToken RS256 certificates and enforce `emailVerified === true`.
   - Parental consent verification tokens are HMAC-SHA256 signed and strictly bound to the authenticated user's `uid` and parent email to prevent cross-account token replay.
   - All API payloads are validated with strict Zod schemas, bounded sliding-window rate limits, and a strict CORS allowlist (returning `403` for untrusted cross-origin requests).
   - Cryptographic webhook verification (`POST /api/webhooks/payments`) checks raw request bodies using constant-time HMAC comparison for Razorpay (`x-razorpay-signature`) and Stripe (`stripe-signature` with a 5-minute replay window) before accepting payment events.
   - Global security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) are enforced on every response, with `X-Frame-Options: DENY` and `Cache-Control: no-store` on all `/api/*` endpoints (and optional `STRICT_FRAME_DENY=true` for standalone production hosts).
   - All private API keys and secrets remain strictly in server-side environment variables documented in `.env.example`.

2. **Database Row-Level Security (`firestore.rules` & `firebase-blueprint.json`)**
   - Default-deny Firestore rules isolate every user profile, patient workspace, discharge summary, note, contact, alert, Ask Before You Leave item, drill session, invite, and grievance record to its verified owner (or invite-linked caregiver where authorized).
   - Rules enforce a hard minor-protection invariant on `users/{userId}`: any account with `isMinor == true` must have `parentalConsentStatus == 'verified'`, `trackingDisabled == true`, and `analyticsConsent == false`.
   - Owner-only `delete` rules enable full cascade erasure across all owned documents during permanent account deletion.

3. **Age Gate & Minor Protection (`src/components/AuthPanel.tsx`, `src/utils/privacyConsent.ts`)**
   - Onboarding requires a region selection and date of birth check (`< 18` India DPDP, `< 16` EU GDPR-K / Other, `< 13` US COPPA).
   - Standard self-signup is blocked for minors until a parent or legal guardian completes the Verifiable Parental Consent (VPC) email-code verification flow, and behavioral tracking / targeted ads / non-essential analytics are permanently locked off for minor accounts.

4. **Consent, Legal Routes, Data Rights & Grievance Redressal**
   - Dedicated routes `/privacy`, `/terms`, `/refund-policy`, `/cookie-policy`, `/grievance`, and `/privacy-controls` are accessible directly by URL path and from the footer.
   - Onboarding and grievance forms use explicit unchecked consent checkboxes linking directly to the Privacy Policy and Terms of Service.
   - A granular Cookie Consent banner blocks all non-essential analytics and personalization scripts by default until the user explicitly clicks Accept.
   - **Privacy & Data Controls** allows signed-in users to withdraw or restore consent, export all owned Firestore records as a JSON file, and permanently delete their Firebase Auth account and cascade-delete all owned database records.
   - A dedicated **Grievance Officer / Data Protection Contact** footer link and `/grievance` page provide direct contact email details, response SLAs, and a tracked complaint submission form.

## PoC Verification

All checks were executed against the compiled codebase and live Express server on `http://localhost:3000`:

- **Build, Typecheck, Security Rules Lint & Dependency Audit:**
  - `npm run build` (`compile_applet`): Passed
  - `tsc --noEmit` (`lint_applet`): Passed
  - `npx eslint .` (including Firestore security rules lint): Passed (0 errors, 0 warnings)
  - `bun audit`: Passed (0 vulnerabilities across 452 packages)
  - Firestore rules deployed successfully to the configured database.
- **HTTP Security Headers:**
  - `GET /` returned `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
  - `POST /api/parental-consent/request` (unauthenticated) returned `401 Unauthorized` with `X-Frame-Options: DENY`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, and `Cache-Control: no-store, no-cache, must-revalidate, private`.
- **Strict CORS Allowlist:**
  - `POST /api/extract-summary` with `Origin: https://evil.example` returned `403`.
- **Payment Webhook Signature Enforcement:**
  - `POST /api/webhooks/payments` without a valid signature header returned `401` (`Missing payment webhook signature header.`).
- **Schema Validation & Grievance Endpoint:**
  - `POST /api/grievance` with an incomplete payload returned `400`.
  - `POST /api/grievance` with a valid, acknowledged payload returned `201` with a generated reference ID (`GRV-...`) and 48-hour / 30-day SLA summary.
- **Dedicated Legal & Compliance Routes:**
  - `GET /privacy`, `/terms`, `/refund-policy`, `/cookie-policy`, `/grievance`, and `/privacy-controls` all returned HTTP `200`.

## Recommended Before Public Launch
- Replace the bracketed organization placeholders in `/privacy`, `/terms`, `/refund-policy`, and `/grievance` with your registered legal entity details and review with qualified privacy counsel.
- Configure `ALLOWED_ORIGINS`, `RAZORPAY_WEBHOOK_SECRET` / `STRIPE_WEBHOOK_SECRET`, and `STRICT_FRAME_DENY=true` in your standalone production environment, and connect an outbound email provider (`SMTP_HOST`) for production parental-consent email delivery.
