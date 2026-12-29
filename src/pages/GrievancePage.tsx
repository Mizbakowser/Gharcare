import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type {
  GrievanceCategory,
  GrievanceRecord,
  PageId,
  PrivacyRegion,
  UserProfile,
} from '../types/gharcare';
import {
  fetchUserGrievances,
  saveGrievanceToFirestore,
} from '../utils/firebaseData';
import {
  GRIEVANCE_OFFICER_EMAIL,
  REGION_OPTIONS,
  submitGrievanceApi,
  type GrievanceSubmissionReceipt,
} from '../utils/privacyConsent';
import { ErrorState } from '../components/StatePanels';

interface GrievancePageProps {
  userProfile: UserProfile | null;
  onNavigate: (page: PageId) => void;
}

const GRIEVANCE_CATEGORIES: Array<{ id: GrievanceCategory; label: string }> = [
  { id: 'data-access', label: 'Data access / portability request' },
  { id: 'data-correction', label: 'Correction of inaccurate personal data' },
  { id: 'data-erasure', label: 'Account deletion / right to erasure' },
  { id: 'consent-withdrawal', label: 'Consent withdrawal or cookie preference issue' },
  { id: 'minor-protection', label: 'Minor protection / parental consent inquiry' },
  { id: 'security-grievance', label: 'Security incident or general DPDP / GDPR complaint' },
];

export function GrievancePage({ userProfile, onNavigate }: GrievancePageProps) {
  const [fullName, setFullName] = useState(userProfile?.displayName || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [region, setRegion] = useState<PrivacyRegion>(userProfile?.region || 'IN');
  const [category, setCategory] = useState<GrievanceCategory>('security-grievance');
  const [details, setDetails] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<GrievanceSubmissionReceipt | null>(null);
  const [pastRequests, setPastRequests] = useState<GrievanceRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (!userProfile) {
      setPastRequests([]);
      return;
    }
    setFullName((prev) => prev || userProfile.displayName);
    setEmail((prev) => prev || userProfile.email);
    setRegion(userProfile.region || 'IN');

    let active = true;
    setLoadingHistory(true);
    void fetchUserGrievances(userProfile.uid)
      .then((records) => {
        if (active) setPastRequests(records);
      })
      .catch(() => {
        if (active) setPastRequests([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid contact email address.');
      return;
    }
    if (details.trim().length < 10) {
      setError('Please describe your privacy or grievance request in at least 10 characters.');
      return;
    }
    if (!acknowledged) {
      setError('Please check the acknowledgement box before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const apiReceipt = await submitGrievanceApi({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        region,
        category,
        details: details.trim(),
      });

      if (userProfile) {
        try {
          const saved = await saveGrievanceToFirestore(userProfile.uid, {
            ticketId: apiReceipt.referenceId,
            fullName: fullName.trim(),
            email: email.trim().toLowerCase(),
            region,
            category,
            details: details.trim(),
          });
          setPastRequests((prev) => [saved, ...prev]);
        } catch {
          // Server ticket already issued; non-fatal if client persistence fails
        }
      }

      setReceipt(apiReceipt);
      setDetails('');
      setAcknowledged(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit your request right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E2D9C8] pb-5">
        <p className="text-xs font-medium text-[#61756F]">
          India DPDP Act · EU GDPR · US COPPA / CCPA
        </p>
        <h1 className="mt-1.5 font-display text-balance text-[clamp(1.55rem,4vw,2.1rem)] font-semibold leading-tight tracking-tight text-[#142320]">
          Grievance Officer &amp; Data Protection Contact
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#3D524C]">
          Contact our designated Grievance Officer / Data Protection Officer for privacy complaints, parental consent inquiries, data rights requests, or security concerns.
        </p>
      </header>

      {/* Contact Details Card */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#142320]">
            <Mail className="h-4 w-4 text-[#145C52]" aria-hidden="true" />
            Dedicated Data Protection Contact
          </div>
          <p className="text-sm text-[#3D524C]">
            <strong className="font-semibold text-[#142320]">Role:</strong> Designated Grievance Officer (DPDP) &amp; Data Protection Officer (GDPR / CCPA)
          </p>
          <p className="text-sm text-[#3D524C]">
            <strong className="font-semibold text-[#142320]">Email:</strong>{' '}
            <a
              href={`mailto:${GRIEVANCE_OFFICER_EMAIL}`}
              className="font-mono font-semibold text-[#145C52] underline underline-offset-2"
            >
              {GRIEVANCE_OFFICER_EMAIL}
            </a>
          </p>
          <p className="text-xs text-[#61756F]">
            Office placeholder: [Designated Grievance Officer Name], [Organization Legal Name], [Registered City, Country].
          </p>
        </div>

        <div className="rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#142320]">
            <Clock className="h-4 w-4 text-[#145C52]" aria-hidden="true" />
            Response Timelines (SLA)
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-[#3D524C]">
            <li>Written acknowledgement within <strong>48 hours</strong> of receipt.</li>
            <li>Substantive resolution within <strong>30 calendar days</strong> (India DPDP, EU GDPR, US CCPA).</li>
            <li>For self-service JSON export, consent withdrawal, or permanent account deletion, use{' '}
              <button
                type="button"
                onClick={() => onNavigate('privacy-controls')}
                className="font-semibold text-[#145C52] underline underline-offset-2 cursor-pointer"
              >
                Privacy &amp; Data Controls
              </button>
              .
            </li>
          </ul>
        </div>
      </section>

      {/* Complaint Submission Form */}
      <section className="rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#145C52]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#142320]">
              Submit a privacy grievance or data rights complaint
            </h2>
            <p className="mt-1 text-sm text-[#3D524C]">
              Every submission receives a tracked reference ID. Please do not paste sensitive medical prescriptions in this general complaint box unless necessary.
            </p>
          </div>
        </div>

        {receipt && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-[#B8DFD4] bg-[#EAF6EF] p-4 text-sm text-[#145C52] space-y-1.5"
          >
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              Grievance submitted — Reference ID:{' '}
              <span className="font-mono font-bold">{receipt.referenceId}</span>
            </div>
            <p>{receipt.slaSummary}</p>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="grv-name" className="block text-sm font-medium text-[#142320]">
                Full name <span className="text-[#C83E37]">*</span>
              </label>
              <input
                id="grv-name"
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 text-sm text-[#142320]"
              />
            </div>

            <div>
              <label htmlFor="grv-email" className="block text-sm font-medium text-[#142320]">
                Contact email <span className="text-[#C83E37]">*</span>
              </label>
              <input
                id="grv-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 text-sm text-[#142320]"
              />
            </div>

            <div>
              <label htmlFor="grv-region" className="block text-sm font-medium text-[#142320]">
                Applicable region
              </label>
              <select
                id="grv-region"
                value={region}
                onChange={(e) => setRegion(e.target.value as PrivacyRegion)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 text-sm text-[#142320]"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="grv-category" className="block text-sm font-medium text-[#142320]">
                Request category
              </label>
              <select
                id="grv-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as GrievanceCategory)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 text-sm text-[#142320]"
              >
                {GRIEVANCE_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="grv-details" className="block text-sm font-medium text-[#142320]">
              Description of your request or complaint <span className="text-[#C83E37]">*</span>
            </label>
            <textarea
              id="grv-details"
              rows={4}
              required
              minLength={10}
              maxLength={2000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the privacy concern, data right request, or parental consent matter..."
              className="mt-1.5 w-full rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#142320]"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-[#E2D9C8] bg-[#F7F3EC] p-3.5 text-xs leading-relaxed text-[#3D524C] cursor-pointer">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#145C52]"
            />
            <span>
              I confirm the information provided is accurate and consent to the Grievance Officer / Data Protection Officer contacting me at the email above to resolve this request under our{' '}
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="font-semibold text-[#145C52] underline underline-offset-2 cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>

          {error && <ErrorState message={error} compact />}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !acknowledged}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#142320] px-6 text-sm font-semibold text-white hover:bg-[#145C52] disabled:bg-[#CFC4AE] disabled:text-[#61756F] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              {submitting ? 'Submitting...' : 'Submit Grievance Request'}
            </button>
          </div>
        </form>
      </section>

      {/* Signed-in user's past grievance history */}
      {userProfile && (
        <section className="rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-[#142320]">
            Your submitted privacy requests
          </h2>
          {loadingHistory ? (
            <p className="mt-3 text-sm text-[#61756F]">Loading your past requests...</p>
          ) : pastRequests.length === 0 ? (
            <p className="mt-2 text-sm text-[#61756F]">
              You have not submitted any grievance or data protection tickets yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EFEAE0]">
              {pastRequests.map((req) => (
                <li key={req.ticketId} className="py-3 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#142320]">
                      {req.ticketId}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#145C52]">
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#61756F]">
                    {req.category} · Region: {req.region} ·{' '}
                    {new Date(req.createdAtMs).toLocaleDateString()}
                  </p>
                  <p className="text-[#3D524C] break-words">{req.details}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
