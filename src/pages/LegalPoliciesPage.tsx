import {
  ArrowRight,
  Cookie,
  FileText,
  Receipt,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  type PageId,
} from '../types/gharcare';
import {
  CONSENT_POLICY_VERSION,
  GRIEVANCE_OFFICER_EMAIL,
} from '../utils/privacyConsent';

export type LegalPolicyRoute = 'privacy' | 'terms' | 'refund-policy' | 'cookie-policy';

interface LegalPoliciesPageProps {
  policy: LegalPolicyRoute;
  onNavigate: (page: PageId) => void;
  onOpenCookieSettings: () => void;
  showReturnToSetup?: boolean;
}

const POLICY_TABS: Array<{
  id: LegalPolicyRoute;
  label: string;
  path: string;
  Icon: typeof ShieldCheck;
}> = [
  { id: 'privacy', label: 'Privacy Policy', path: '/privacy', Icon: ShieldCheck },
  { id: 'terms', label: 'Terms of Service', path: '/terms', Icon: Scale },
  { id: 'refund-policy', label: 'Refund Policy', path: '/refund-policy', Icon: Receipt },
  { id: 'cookie-policy', label: 'Cookie Policy', path: '/cookie-policy', Icon: Cookie },
];

export function LegalPoliciesPage({
  policy,
  onNavigate,
  onOpenCookieSettings,
  showReturnToSetup = false,
}: LegalPoliciesPageProps) {
  return (
    <div className="space-y-8">
      {showReturnToSetup && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-4 py-3 text-sm text-[#0F2537]">
          <span>Finished reviewing our policies? Return to complete your account setup.</span>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0D6E6E] px-4 text-xs font-semibold text-white hover:bg-[#095555] transition-colors cursor-pointer"
          >
            Back to Account Setup
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
      <header className="border-b border-[#DCEAE6] pb-6">
        <p className="text-xs font-medium text-[#5B7083]">
          Legal &amp; multi-region privacy compliance · Version {CONSENT_POLICY_VERSION}
        </p>
        <h1 className="mt-1.5 font-display text-balance text-[clamp(1.55rem,4vw,2.1rem)] font-semibold leading-tight tracking-tight text-[#0F2537]">
          {policy === 'privacy' && 'Privacy Policy'}
          {policy === 'terms' && 'Terms of Service'}
          {policy === 'refund-policy' && 'Refund & Cancellation Policy'}
          {policy === 'cookie-policy' && 'Cookie & Storage Policy'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#344B5E]">
          Structured legal placeholder tailored for GharCare across India&apos;s DPDP Act, EU GDPR, and US COPPA/CCPA. Replace bracketed entity details and have qualified legal counsel review before broad commercial launch.
        </p>

        {/* Clean policy switcher */}
        <nav
          aria-label="Legal policy pages"
          className="mt-5 flex flex-wrap gap-2"
        >
          {POLICY_TABS.map(({ id, label, Icon }) => {
            const active = policy === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F2537] bg-[#0F2537] text-white'
                    : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#344B5E] hover:border-[#0F2537] hover:text-[#0F2537]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      {policy === 'privacy' && (
        <article className="space-y-5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-7 text-sm leading-relaxed text-[#344B5E]">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              1. Data Fiduciary / Controller &amp; Scope
            </h2>
            <p>
              <strong>[Organization Legal Name, e.g., GharCare Health Technologies Pvt. Ltd.]</strong> (&ldquo;GharCare&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) operates this discharge-instruction companion application. This Privacy Policy explains how we collect, use, store, and protect personal data under India&apos;s Digital Personal Data Protection (DPDP) Act, the EU General Data Protection Regulation (GDPR), and the US Children&apos;s Online Privacy Protection Act (COPPA) &amp; California Consumer Privacy Act (CCPA/CPRA).
            </p>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              2. Data We Collect &amp; Purpose Limitation
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Account &amp; Identity Data:</strong> Google account email, display name, role (Patient or Caregiver), privacy region, and date of birth used solely for authentication and age-gate protection.
              </li>
              <li>
                <strong>Care Workspace Records:</strong> Discharge summaries you paste or upload, daily checklist states, care log notes, emergency contacts, Ask Before You Leave questions, and 2 AM Drill progress.
              </li>
              <li>
                <strong>Document Processing:</strong> Uploaded PDFs or images (max 5 MB) are sent over HTTPS to our authenticated backend solely to extract explicit discharge instructions and are not retained on server disk.
              </li>
              <li>
                <strong>Strict Isolation:</strong> Every workspace is enforced with database Row-Level Security rules so only the verified patient owner and explicitly invite-linked caregivers can read or update records.
              </li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              3. Children&apos;s &amp; Minor Protection (DPDP, COPPA, GDPR-K)
            </h2>
            <p>
              Users under <strong>18</strong> in India, under <strong>16</strong> in the EU/EEA or other regions, or under <strong>13</strong> in the United States cannot self-register without completing our Verifiable Parental Consent (VPC) verification flow. For all minor accounts, behavioral tracking, targeted advertising, and non-essential analytics are permanently disabled at both the interface and database-rule layers.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              4. Your Statutory Data Rights
            </h2>
            <p>
              Regardless of region, you have the right to access, correct, export (JSON portability), withdraw consent, and permanently erase your account and all linked workspace records. You can exercise these rights immediately in{' '}
              <button
                type="button"
                onClick={() => onNavigate('privacy-controls')}
                className="font-semibold text-[#0D6E6E] underline underline-offset-2 cursor-pointer"
              >
                Privacy &amp; Data Controls
              </button>
              . We do not sell or share personal health information for cross-context behavioral advertising.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              5. Retention, Security &amp; Grievance Redressal
            </h2>
            <p>
              We retain workspace data only while your account remains active or until you request permanent erasure. For privacy inquiries, data protection complaints, or DPDP Grievance Officer contact, email{' '}
              <a
                href={`mailto:${GRIEVANCE_OFFICER_EMAIL}`}
                className="font-semibold text-[#0D6E6E] underline underline-offset-2"
              >
                {GRIEVANCE_OFFICER_EMAIL}
              </a>{' '}
              or submit a tracked complaint via our{' '}
              <button
                type="button"
                onClick={() => onNavigate('grievance')}
                className="font-semibold text-[#0D6E6E] underline underline-offset-2 cursor-pointer"
              >
                Grievance Officer / Data Protection Contact
              </button>{' '}
              page.
            </p>
          </section>
        </article>
      )}

      {policy === 'terms' && (
        <article className="space-y-5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-7 text-sm leading-relaxed text-[#344B5E]">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              1. Medical Disclaimer &amp; Educational Scope
            </h2>
            <p className="rounded-lg border border-[#F3D8A8] bg-[#FEF8EC] px-4 py-3 font-semibold text-[#78350F]">
              {MANDATORY_DISCLAIMER} Practice drills are for preparation only — in any real medical emergency, call 108 or your local emergency number immediately.
            </p>
            <p>
              GharCare is an informational home-care organizer. It does not practice medicine, diagnose conditions, recommend dose changes, or replace a licensed physician, nurse, or pharmacist.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              2. Account Eligibility &amp; Caregiver Invites
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>You must provide an accurate date of birth and complete parental verification if you are below the statutory age threshold for your region.</li>
              <li>Patients control caregiver access via single-use 8-character invite codes and may revoke access at any time.</li>
              <li>You agree to upload only discharge documents you are legally authorized to manage for yourself or a consenting family member.</li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              3. Acceptable Use &amp; Security
            </h2>
            <p>
              You may not attempt to bypass authentication, probe other users&apos; workspace records, abuse AI extraction or translation rate limits, or upload unlawful or malicious files. Accounts violating security boundaries may be suspended to protect other families.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              4. Governing Law &amp; Entity Placeholder
            </h2>
            <p>
              These Terms are operated by <strong>[Organization Legal Name]</strong>, located at <strong>[Registered Office Address]</strong>. Nothing in these Terms limits mandatory consumer or data-protection rights granted under the India DPDP Act, EU GDPR, or US state privacy laws.
            </p>
          </section>
        </article>
      )}

      {policy === 'refund-policy' && (
        <article className="space-y-5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-7 text-sm leading-relaxed text-[#344B5E]">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              1. Free Core Access &amp; Future Paid Plans
            </h2>
            <p>
              GharCare&apos;s core family care workspace is currently free to use. Where optional paid subscriptions, caregiver seats, or hospital-partner plans are offered through verified payment gateways (Razorpay or Stripe), this Refund &amp; Cancellation Policy applies.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              2. Cancellation &amp; 14-Day Cooling-Off Window
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Anytime Cancellation:</strong> You may cancel any recurring subscription before the next billing cycle to prevent future charges.
              </li>
              <li>
                <strong>Refund Eligibility:</strong> Full refunds are available within <strong>14 calendar days</strong> of an initial subscription purchase (including EU statutory withdrawal rights) or in the event of duplicate billing or verified technical outage.
              </li>
              <li>
                <strong>Verified Fulfillment:</strong> Paid plan upgrades are activated only after cryptographic server-side webhook verification from Razorpay or Stripe.
              </li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              3. How to Request a Refund
            </h2>
            <p>
              Email <strong>[billing@gharcare.example]</strong> or contact{' '}
              <a
                href={`mailto:${GRIEVANCE_OFFICER_EMAIL}`}
                className="font-semibold text-[#0D6E6E] underline underline-offset-2"
              >
                {GRIEVANCE_OFFICER_EMAIL}
              </a>{' '}
              with your account email and payment receipt ID. Approved refunds are returned to the original payment method within <strong>5–10 business days</strong>.
            </p>
          </section>
        </article>
      )}

      {policy === 'cookie-policy' && (
        <article className="space-y-5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-7 text-sm leading-relaxed text-[#344B5E]">
          <section className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              1. Consent-First Blocking Standard
            </h2>
            <p>
              GharCare blocks all non-essential analytics, personalization, and third-party tracking scripts by default until you explicitly click <strong>Accept</strong> in the Cookie Consent banner. For minor accounts and users who have withdrawn consent, non-essential scripts remain permanently disabled.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              2. Categories of Cookies &amp; Local Storage
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCEAE6] text-xs font-semibold text-[#5B7083]">
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Purpose</th>
                    <th className="py-2.5">Default state</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF5F2]">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#0F2537]">Strictly Essential</td>
                    <td className="py-3 pr-4">Firebase Auth session persistence, security CSRF/origin protection, selected reading language, and storing your cookie consent choice.</td>
                    <td className="py-3 font-medium text-[#0D6E6E]">Always active</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#0F2537]">Analytics (Non-Essential)</td>
                    <td className="py-3 pr-4">Aggregated usability metrics to improve clarity of care plans. Blocked until explicit opt-in; never active for minors.</td>
                    <td className="py-3 font-medium text-[#5B7083]">Blocked by default</td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#0F2537]">Personalization (Non-Essential)</td>
                    <td className="py-3 pr-4">Optional non-essential interface preferences beyond accessibility text size. Blocked until explicit opt-in; never active for minors.</td>
                    <td className="py-3 font-medium text-[#5B7083]">Blocked by default</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3 border-t border-[#EBF5F2] pt-5">
            <h2 className="font-display text-lg font-semibold text-[#0F2537]">
              3. Manage Your Cookie Choices
            </h2>
            <p>
              You can update or revoke your non-essential cookie preferences at any time without losing access to your essential care plan workspace.
            </p>
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F2537] px-4 text-sm font-semibold text-white hover:bg-[#0D6E6E] transition-colors cursor-pointer"
            >
              <Cookie className="h-4 w-4" aria-hidden="true" />
              Open Cookie Preferences
            </button>
          </section>
        </article>
      )}

      {/* Cross-links to Privacy Controls & Grievance Officer */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('privacy-controls')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0D6E6E] px-5 text-sm font-semibold text-white hover:bg-[#095555] transition-colors cursor-pointer"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Privacy &amp; Data Controls
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('grievance')}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#0F2537] hover:border-[#0F2537] transition-colors cursor-pointer"
        >
          Grievance Officer / Data Protection Contact
        </button>
      </div>
    </div>
  );
}
