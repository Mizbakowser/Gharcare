import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cookie,
  Download,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { PageId, PrivacyRegion, UserProfile } from '../types/gharcare';
import {
  REGION_OPTIONS,
  type CookieConsentPreferences,
} from '../utils/privacyConsent';
import { ErrorState } from './StatePanels';

interface PrivacyControlsPanelProps {
  userProfile: UserProfile | null;
  cookieConsent: CookieConsentPreferences;
  onUpdatePrivacy: (updates: {
    region?: PrivacyRegion;
    consentAccepted?: boolean;
    analyticsConsent?: boolean;
  }) => Promise<void>;
  onExportData: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onOpenCookieSettings: () => void;
  onNavigate: (page: PageId) => void;
  onSignIn: () => void;
}

export function PrivacyControlsPanel({
  userProfile,
  cookieConsent,
  onUpdatePrivacy,
  onExportData,
  onDeleteAccount,
  onOpenCookieSettings,
  onNavigate,
  onSignIn,
}: PrivacyControlsPanelProps) {
  const [busyAction, setBusyAction] = useState<'consent' | 'export' | 'delete' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [reconsentChecked, setReconsentChecked] = useState(false);

  const isMinor = Boolean(userProfile?.isMinor);
  const consentActive = userProfile?.consentAccepted !== false;

  const handleToggleConsent = async (accept: boolean) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction('consent');
    try {
      await onUpdatePrivacy({
        consentAccepted: accept,
        analyticsConsent: false,
      });
      setReconsentChecked(false);
      setStatusMessage(
        accept
          ? 'Your processing consent is active again. Non-essential tracking remains off unless you opt in.'
          : 'Consent withdrawn. Non-essential tracking and analytics have been immediately disabled. You may export your data or permanently delete your account below.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not update your consent status right now. Please try again.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRegionChange = async (region: PrivacyRegion) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction('consent');
    try {
      await onUpdatePrivacy({ region });
      setStatusMessage(`Privacy jurisdiction updated to ${region}.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not update your privacy region right now.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction('export');
    try {
      await onExportData();
      setStatusMessage('Your complete GharCare data archive has been downloaded as JSON.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not export your data right now. Please try again.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyAction('delete');
    try {
      await onDeleteAccount();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not delete your account right now. Please sign in freshly and try again.'
      );
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E2E8F0] pb-5">
        <p className="text-xs font-medium text-[#64748B]">
          DPDP Act · GDPR · CCPA / COPPA Data Rights
        </p>
        <h1 className="mt-1.5 font-display text-balance text-[clamp(1.55rem,4vw,2.1rem)] font-semibold leading-tight tracking-tight text-[#0F172A]">
          Privacy &amp; Data Controls
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#334155]">
          Manage your processing consent, cookie choices, JSON data portability export, or permanent account and database erasure.
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EAF6EF] p-4 text-sm font-medium text-[#1652A8]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && <ErrorState message={errorMessage} compact />}

      {/* Cookie Preferences Card (Available signed in or signed out) */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-base font-semibold text-[#0F172A]">
              <Cookie className="h-5 w-5 text-[#1652A8]" aria-hidden="true" />
              Cookie &amp; Non-Essential Script Controls
            </div>
            <p className="text-sm text-[#334155]">
              Essential storage: <strong>Active</strong> · Analytics:{' '}
              <strong>{!isMinor && cookieConsent.analytics ? 'Allowed' : 'Blocked'}</strong> · Personalization:{' '}
              <strong>{!isMinor && cookieConsent.personalization ? 'Allowed' : 'Blocked'}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors whitespace-nowrap cursor-pointer"
          >
            Manage Cookie Banner
          </button>
        </div>
      </section>

      {!userProfile ? (
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Sign in to manage account-level data rights
          </h2>
          <p className="text-sm leading-relaxed text-[#334155]">
            Sign in to withdraw account consent, export all your Firestore records as JSON, or permanently delete your account and cascade-delete your workspace records.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#1652A8] px-5 text-sm font-semibold text-white hover:bg-[#103F85] cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={() => onNavigate('grievance')}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
            >
              Contact Grievance Officer
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Account Privacy Overview */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#1652A8]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                Account privacy summary
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
              <div className="rounded-lg border border-[#EDF2F8] bg-[#F5F7FB] p-3.5">
                <p className="text-xs font-medium text-[#64748B]">Processing consent</p>
                <p className={`mt-1 font-semibold ${consentActive ? 'text-[#1652A8]' : 'text-[#DC2626]'}`}>
                  {consentActive ? 'Active' : 'Withdrawn'}
                </p>
              </div>
              <div className="rounded-lg border border-[#EDF2F8] bg-[#F5F7FB] p-3.5">
                <p className="text-xs font-medium text-[#64748B]">Age &amp; minor protection</p>
                <p className="mt-1 font-semibold text-[#0F172A]">
                  {isMinor ? 'Minor (Parental consent verified)' : 'Adult account'}
                </p>
              </div>
              <div className="rounded-lg border border-[#EDF2F8] bg-[#F5F7FB] p-3.5">
                <p className="text-xs font-medium text-[#64748B]">Behavioral tracking</p>
                <p className="mt-1 font-semibold text-[#1652A8]">
                  {isMinor || userProfile.trackingDisabled !== false
                    ? 'Disabled'
                    : 'Opt-in only'}
                </p>
              </div>
            </div>

            {isMinor && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[#BFDBFE] bg-[#EAF6EF] px-4 py-3 text-xs leading-relaxed text-[#1652A8]">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Minor Protection Lock (DPDP / COPPA / GDPR-K): Behavioral tracking, targeted ads, and non-essential analytics are permanently disabled for this account
                  {userProfile.parentEmail ? ` (Guardian on record: ${userProfile.parentEmail})` : ''}.
                </span>
              </div>
            )}

            <div className="max-w-sm pt-1">
              <label htmlFor="privacy-region-select" className="block text-xs font-semibold text-[#334155]">
                Privacy jurisdiction
              </label>
              <select
                id="privacy-region-select"
                disabled={busyAction !== null}
                value={userProfile.region || 'IN'}
                onChange={(e) => void handleRegionChange(e.target.value as PrivacyRegion)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A]"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* (a) Withdraw Consent */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                1. Withdraw or restore data processing consent
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                Under DPDP Section 6(4), GDPR Article 7(3), and CCPA, you may withdraw consent at any time. Withdrawing consent immediately disables all non-essential tracking and flags your account as consent-withdrawn.
              </p>
            </div>

            {consentActive ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleToggleConsent(false)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#F3D8A8] bg-[#FEF7E8] px-4 text-sm font-semibold text-[#92400E] hover:bg-[#FDECC8] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {busyAction === 'consent' && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                Withdraw consent now
              </button>
            ) : (
              <div className="space-y-3 rounded-lg border border-[#F3D8A8] bg-[#FEF7E8] p-4">
                <p className="text-sm font-medium text-[#78350F]">
                  Your consent is currently withdrawn. Non-essential tracking is off. If you would like to resume normal processing, review our policies and explicitly confirm below.
                </p>
                <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reconsentChecked}
                    onChange={(e) => setReconsentChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#1652A8]"
                  />
                  <span>
                    I explicitly re-grant consent to the{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('privacy')}
                      className="font-semibold text-[#1652A8] underline cursor-pointer"
                    >
                      Privacy Policy
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('terms')}
                      className="font-semibold text-[#1652A8] underline cursor-pointer"
                    >
                      Terms of Service
                    </button>
                    .
                  </span>
                </label>
                <button
                  type="button"
                  disabled={busyAction !== null || !reconsentChecked}
                  onClick={() => void handleToggleConsent(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1652A8] px-4 text-sm font-semibold text-white hover:bg-[#115536] disabled:bg-[#CBD5E1] disabled:text-[#64748B] disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {busyAction === 'consent' && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  Restore consent
                </button>
              </div>
            )}
          </section>

          {/* (b) Export Data as JSON */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                2. Export your personal data (JSON)
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#334155]">
                Download a complete, machine-readable JSON copy of your account profile, discharge summaries, checklists, notes, contacts, alerts, Ask Before You Leave list, 2 AM Drill sessions, caregiver links, and grievance tickets.
              </p>
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleExport()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1652A8] px-5 text-sm font-semibold text-white hover:bg-[#103F85] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {busyAction === 'export' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              {busyAction === 'export' ? 'Preparing JSON export...' : 'Download my data (.json)'}
            </button>
          </section>

          {/* (c) Permanent Account & Cascade Database Deletion */}
          <section className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#7F1D1D]">
                  3. Permanently delete account &amp; erase all records
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#7F1D1D]">
                  This action permanently deletes your Firebase Auth account and cascade-deletes every Firestore record you own (workspace, summaries, notes, contacts, alerts, drill sessions, invites, caregiver links, and grievance tickets). This cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 max-w-xs">
                <label
                  htmlFor="delete-confirm-input"
                  className="block text-xs font-semibold text-[#7F1D1D]"
                >
                  Type <span className="font-mono">DELETE</span> to confirm permanent erasure
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  autoComplete="off"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-[#FECACA] bg-[#FFFFFF] px-3.5 font-mono text-sm font-semibold text-[#7F1D1D]"
                />
              </div>

              <button
                type="button"
                disabled={
                  busyAction !== null ||
                  deleteConfirmText.trim().toUpperCase() !== 'DELETE'
                }
                onClick={() => void handlePermanentDelete()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:bg-[#E5B8B5] disabled:text-white/80 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {busyAction === 'delete' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                {busyAction === 'delete'
                  ? 'Deleting account & records...'
                  : 'Permanently delete my account'}
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
