# Security Summary

GharCare has undergone an end-to-end quality assurance and security audit across its patient, caregiver, backend API, database access rules, and privacy compliance workflows.

## Key Safeguards Implemented

1. **Server-Side Authentication, Cross-Patient Authorization & Input Validation (`server.ts`)**
   - Protected API routes (`/api/extract-summary`, `/api/push/subscribe`, `/api/push/unsubscribe`, `/api/push/sync-schedule`, `/api/push/test-in-1-min`, `/api/push/notify-chat`, `/api/parental-consent/request`, `/api/parental-consent/verify`) verify Firebase ID tokens against Google's RS256 signing certificates and enforce `emailVerified === true`.
   - **Cross-Patient Workspace Isolation on Push Endpoints:** `/api/push/subscribe`, `/api/push/sync-schedule`, `/api/push/test-in-1-min`, and `/api/push/notify-chat` verify that the authenticated caller either owns the target `patientId` or is an active linked caregiver in Firestore before subscribing, updating reminder schedules, or sending family push notifications (returning `403 Forbidden` on unauthorized cross-patient requests).
   - **Web Push Endpoint Hardening:** `/api/push/subscribe` validates that every push subscription URL uses `https:` on a public hostname (rejecting `http:`, credentials, non-443 ports, localhost, internal suffixes, and raw IP addresses).
   - **Fail-Closed External Cron Trigger:** `POST /api/push/dispatch-due` is rate-limited and fails closed (`503`) if `REMINDER_CRON_SECRET` is not configured, while the server's internal reminder loop continues running safely.
   - All API payloads are validated with strict Zod schemas, bounded sliding-window rate limits, and a strict CORS allowlist (returning `403` for untrusted cross-origin requests).
   - Cryptographic webhook verification (`POST /api/webhooks/payments`) checks raw request bodies using constant-time HMAC comparison for Razorpay (`x-razorpay-signature`) and Stripe (`stripe-signature` with a 5-minute replay window).
   - Global security headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) are enforced on every response, with `X-Frame-Options: DENY` and `Cache-Control: no-store` on all `/api/*` endpoints, and `'unsafe-eval'` removed from production CSP.
   - All private API keys and secrets remain strictly in server-side environment variables documented in `.env.example`.

2. **Database Row-Level Security (`firestore.rules` & `firebase-blueprint.json`)**
   - Default-deny Firestore rules isolate every user profile, patient workspace, discharge summary, note, contact, alert, Ask Before You Leave item, drill session, invite, and grievance record to its verified owner (or invite-linked caregiver where authorized).
   - Rules enforce a hard minor-protection invariant on `users/{userId}`: any account with `isMinor == true` must have `parentalConsentStatus == 'verified'`, `trackingDisabled == true`, and `analyticsConsent == false`.
   - Owner-only `delete` rules enable full cascade erasure across all owned documents during permanent account deletion.

3. **Age Gate, Minor Protection & Privacy Rights**
   - Onboarding requires a region selection and date of birth check (`< 18` India DPDP, `< 16` EU GDPR-K / Other, `< 13` US COPPA) with Verifiable Parental Consent (VPC) and tracking permanently disabled for minor accounts.
   - Dedicated routes `/privacy`, `/terms`, `/refund-policy`, `/cookie-policy`, `/grievance`, and `/privacy-controls` provide full privacy disclosures, consent controls, JSON data export, account deletion, and grievance tracking.

## PoC Verification

All checks were executed against the compiled codebase and live Express server on `http://localhost:3000`:

- **Build, Typecheck, Security Rules Lint & Dependency Audit:**
  - `npm run build` (`compile_applet`): Passed
  - `tsc --noEmit` (`lint_applet`): Passed
  - `npx eslint firestore.rules`: Passed (0 errors, 0 warnings)
  - `bun audit`: Passed (0 vulnerabilities across 459 packages)
- **HTTP Security Headers & Production CSP:**
  - `GET /` returned `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
  - All `/api/*` responses returned `X-Frame-Options: DENY`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, and `Cache-Control: no-store`.
- **Authentication, Cross-Origin & Cron Isolation:**
  - Unauthenticated requests to `/api/extract-summary`, `/api/push/subscribe`, `/api/push/sync-schedule`, `/api/push/notify-chat`, and `/api/parental-consent/request` all returned `401 Unauthorized`.
  - Unauthenticated requests to `/api/push/dispatch-due` without a valid cron secret returned `401` (or `503` when unconfigured).
  - Cross-origin requests with `Origin: https://evil.example` returned `403` (`Cross-origin request blocked by CORS policy.`).
- **Payment Webhook Signature Enforcement:**
  - `POST /api/webhooks/payments` with missing or invalid Stripe/Razorpay signatures returned `401`.
- **Translation, Native Read Aloud & Legal Routes:**
  - `POST /api/translate-texts` (`targetLang: "hi"`) returned HTTP `200` with natural Hindi output.
  - `POST /api/speak-text-stream` (`lang: "en"`) returned HTTP `200` streaming 24 kHz PCM audio (`application/octet-stream`).
  - `GET /privacy`, `/terms`, `/refund-policy`, `/cookie-policy`, `/grievance`, and `/privacy-controls` all returned HTTP `200`.

## Recommended Before Public Launch
- Replace the bracketed organization placeholders in `/privacy`, `/terms`, `/refund-policy`, and `/grievance` with your registered legal entity details and review with qualified privacy counsel.
- Move closed-tab Web Push subscriptions, VAPID keys, and reminder schedules from local server files (`.push-store.json` / `.vapid-keys.json`) to durable cloud storage / Secret Manager before scaling across multiple stateless instances.
- Implement full Hospital Staff multi-tenant workflows and live Billing / Subscription management before launching paid or hospital-partner tiers.
