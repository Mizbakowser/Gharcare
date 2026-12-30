import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  MailCheck,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { PageId, PrivacyRegion, UserRole } from '../types/gharcare';
import type { AccountOnboardingCompliance } from '../utils/firebaseData';
import {
  calculateAgeFromDob,
  isMinorForRegion,
  REGION_AGE_THRESHOLDS,
  REGION_OPTIONS,
  requestParentalConsentChallenge,
  verifyParentalConsentChallenge,
} from '../utils/privacyConsent';
import { ErrorState } from './StatePanels';

interface SignInPromptProps {
  title?: string;
  description?: string;
  loading: boolean;
  error: string | null;
  onSignIn: () => void;
  onNavigate?: (page: PageId) => void;
}

export function SignInPrompt({
  title = 'Sign in to GharCare',
  description = 'Sign in with Google to save discharge instructions securely, sync daily checklists, and link patients with family caregivers.',
  loading,
  error,
  onSignIn,
  onNavigate,
}: SignInPromptProps) {
  return (
    <section className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] shadow-[0_2px_10px_rgba(15,37,55,0.05)]">
      <div className="bg-[#0F2537] px-5 py-5 sm:px-8 sm:py-6 text-[#F4FAF8]">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-6 w-6 shrink-0 text-[#5EEAD4]"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8FA8BA]">
              Private family workspace
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              {title}
            </h2>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <p className="text-[0.98rem] leading-relaxed text-[#344B5E]">
          {description}
        </p>

        {error && (
          <div className="mt-5">
            <ErrorState message={error} onRetry={onSignIn} retryLabel="Try sign-in again" compact />
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            disabled={loading}
            onClick={onSignIn}
            className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-lg bg-[#0D6E6E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#095555] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />
            ) : (
              <LogIn className="h-5 w-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            )}
            {loading ? 'Signing in...' : 'Sign in with Google'}
          </button>
        </div>

        <p className="mt-4 text-sm text-[#5B7083]">
          Each user sees only their own data or a linked patient&apos;s data shared with a one-time invite code. Review our{' '}
          {onNavigate ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="font-semibold text-[#0D6E6E] underline underline-offset-2 hover:text-[#0D6E6E] cursor-pointer"
              >
                Privacy Policy
              </button>
              {' '}and{' '}
              <button
                type="button"
                onClick={() => onNavigate('terms')}
                className="font-semibold text-[#0D6E6E] underline underline-offset-2 hover:text-[#0D6E6E] cursor-pointer"
              >
                Terms of Service
              </button>
              .
            </>
          ) : (
            'Privacy Policy and Terms of Service.'
          )}
        </p>
      </div>
    </section>
  );
}

interface RoleOnboardingProps {
  defaultName: string;
  userEmail?: string;
  loading: boolean;
  error: string | null;
  onSelectRole: (
    role: UserRole,
    displayName: string,
    compliance: AccountOnboardingCompliance
  ) => void;
  onNavigate?: (page: PageId) => void;
}

export function RoleOnboarding({
  defaultName,
  userEmail = '',
  loading,
  error,
  onSelectRole,
  onNavigate,
}: RoleOnboardingProps) {
  const [name, setName] = useState(defaultName);
  const [chosenRole, setChosenRole] = useState<UserRole | null>(null);
  const [region, setRegion] = useState<PrivacyRegion>('IN');
  const [dateOfBirth, setDateOfBirth] = useState('');

  // Unchecked by default per DPDP / GDPR / CCPA explicit consent rules
  const [consentChecked, setConsentChecked] = useState(false);

  // Verifiable Parental Consent state (for minors)
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'email' | 'preview-sandbox' | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [parentAffirmed, setParentAffirmed] = useState(false);
  const [parentVerified, setParentVerified] = useState(false);
  const [vpcBusy, setVpcBusy] = useState(false);
  const [vpcError, setVpcError] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const age = calculateAgeFromDob(dateOfBirth);
  const dobEntered = dateOfBirth.length === 10;
  const dobValid = age !== null;
  const isMinor = dobValid && isMinorForRegion(dateOfBirth, region);
  const regionThreshold = REGION_AGE_THRESHOLDS[region];

  const resetVpcIfNeeded = () => {
    setChallengeToken(null);
    setDeliveryMode(null);
    setPreviewCode(null);
    setVerificationCode('');
    setParentAffirmed(false);
    setParentVerified(false);
    setVpcError(null);
  };

  const handleRequestParentalCode = async () => {
    setVpcError(null);
    const cleanParentName = parentName.trim();
    const cleanParentEmail = parentEmail.trim().toLowerCase();

    if (!cleanParentName) {
      setVpcError('Please enter the parent or legal guardian full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanParentEmail)) {
      setVpcError('Please enter a valid parent or legal guardian email address.');
      return;
    }
    if (userEmail && cleanParentEmail === userEmail.trim().toLowerCase()) {
      setVpcError('Parent or guardian email must be different from the minor account email.');
      return;
    }

    setVpcBusy(true);
    try {
      const challenge = await requestParentalConsentChallenge({
        region,
        dateOfBirth,
        childDisplayName: (name.trim() || defaultName).slice(0, 120),
        parentName: cleanParentName,
        parentEmail: cleanParentEmail,
      });
      setChallengeToken(challenge.challengeToken);
      setDeliveryMode(challenge.deliveryMode);
      setPreviewCode(challenge.previewVerificationCode ?? null);
      setParentVerified(false);
    } catch (err) {
      setVpcError(
        err instanceof Error
          ? err.message
          : 'Could not send a parental consent code right now.'
      );
    } finally {
      setVpcBusy(false);
    }
  };

  const handleVerifyParentalCode = async () => {
    if (!challengeToken) return;
    setVpcError(null);
    const cleanCode = verificationCode.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setVpcError('Please enter the 6-digit verification code sent to the parent email.');
      return;
    }
    if (!parentAffirmed) {
      setVpcError('The parent or legal guardian must check the affirmation box to verify consent.');
      return;
    }

    setVpcBusy(true);
    try {
      await verifyParentalConsentChallenge({
        challengeToken,
        verificationCode: cleanCode,
        parentEmail: parentEmail.trim().toLowerCase(),
      });
      setParentVerified(true);
      setVpcError(null);
    } catch (err) {
      setVpcError(
        err instanceof Error
          ? err.message
          : 'Incorrect or expired verification code. Please try again.'
      );
    } finally {
      setVpcBusy(false);
    }
  };

  const canContinue =
    Boolean(chosenRole) &&
    dobValid &&
    consentChecked &&
    (!isMinor || parentVerified) &&
    !loading &&
    !vpcBusy;

  const handleContinue = () => {
    if (!chosenRole || !canContinue) return;
    onSelectRole(chosenRole, name.trim() || defaultName, {
      region,
      dateOfBirth,
      isMinor,
      parentalConsentStatus: isMinor ? 'verified' : 'not-required',
      parentName: isMinor ? parentName.trim() : undefined,
      parentEmail: isMinor ? parentEmail.trim().toLowerCase() : undefined,
      consentAccepted: true,
      analyticsConsent: false,
    });
  };

  return (
    <section className="mx-auto max-w-3xl rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-8">
      <p className="text-xs font-medium text-[#5B7083]">
        Account setup &amp; privacy verification
      </p>
      <h1 className="mt-1.5 font-display text-[clamp(1.5rem,4vw,2rem)] font-semibold text-[#0F2537]">
        Complete your GharCare profile
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[#344B5E]">
        Choose your role, confirm your region and date of birth for age protection (India DPDP, EU GDPR-K, US COPPA), and review our privacy terms.
      </p>

      {/* Name, Region & Date of Birth */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="onboarding-name" className="block text-sm font-medium text-[#0F2537]">
            Your name (shown to linked family members)
          </label>
          <input
            id="onboarding-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 min-h-[46px] w-full max-w-md rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-4 text-sm text-[#0F2537]"
          />
        </div>

        <div>
          <label htmlFor="onboarding-region" className="block text-sm font-medium text-[#0F2537]">
            Country / Privacy jurisdiction
          </label>
          <select
            id="onboarding-region"
            value={region}
            onChange={(e) => {
              setRegion(e.target.value as PrivacyRegion);
              resetVpcIfNeeded();
            }}
            className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-sm text-[#0F2537]"
          >
            {REGION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} ({opt.minAge}+)
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-[#5B7083]">
            {REGION_OPTIONS.find((opt) => opt.id === region)?.framework}
          </p>
        </div>

        <div>
          <label htmlFor="onboarding-dob" className="block text-sm font-medium text-[#0F2537]">
            Date of birth <span className="text-[#D14338]">*</span>
          </label>
          <input
            id="onboarding-dob"
            type="date"
            max={todayIso}
            min="1900-01-01"
            required
            value={dateOfBirth}
            onChange={(e) => {
              setDateOfBirth(e.target.value);
              resetVpcIfNeeded();
            }}
            className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-sm text-[#0F2537]"
          />
          {dobEntered && !dobValid && (
            <p className="mt-1 text-xs font-medium text-[#D14338]">
              Please enter a valid date of birth in the past.
            </p>
          )}
          {dobValid && !isMinor && (
            <p className="mt-1 text-xs font-medium text-[#0D6E6E]">
              Age verified ({age} years old) — eligible for standard account setup.
            </p>
          )}
        </div>
      </div>

      {/* Minor Age Gate & Verifiable Parental Consent Flow */}
      {isMinor && (
        <div
          role="region"
          aria-label="Verifiable Parental Consent"
          className="mt-6 rounded-xl border border-[#F3D8A8] bg-[#FEF8EC] p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-base font-semibold text-[#0F2537]">
                Parental consent required (under age {regionThreshold})
              </h2>
              <p className="text-sm leading-relaxed text-[#78350F]">
                Standard self-signup is blocked for users under {regionThreshold} in your selected region. A parent or legal guardian must verify consent below before this account can be created.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-[#E6C994] bg-[#FFFFFF]/80 px-3.5 py-3 text-xs leading-relaxed text-[#344B5E]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-[#0F2537]">Automatic Minor Protection:</strong>{' '}
              Behavioral tracking, targeted advertising, and non-essential analytics are permanently disabled for this account.
            </span>
          </div>

          {!parentVerified ? (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="vpc-parent-name" className="block text-xs font-semibold text-[#0F2537]">
                    Parent / legal guardian full name
                  </label>
                  <input
                    id="vpc-parent-name"
                    type="text"
                    maxLength={120}
                    value={parentName}
                    onChange={(e) => {
                      setParentName(e.target.value);
                      setChallengeToken(null);
                    }}
                    placeholder="e.g. Sunita Sharma"
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm text-[#0F2537]"
                  />
                </div>
                <div>
                  <label htmlFor="vpc-parent-email" className="block text-xs font-semibold text-[#0F2537]">
                    Parent / legal guardian email
                  </label>
                  <input
                    id="vpc-parent-email"
                    type="email"
                    maxLength={254}
                    value={parentEmail}
                    onChange={(e) => {
                      setParentEmail(e.target.value);
                      setChallengeToken(null);
                    }}
                    placeholder="parent@example.com"
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm text-[#0F2537]"
                  />
                </div>
              </div>

              <div>
                <button
                  type="button"
                  disabled={vpcBusy}
                  onClick={() => void handleRequestParentalCode()}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0F2537] px-4 text-sm font-semibold text-white hover:bg-[#0D6E6E] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {vpcBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <MailCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                  {challengeToken ? 'Resend verification code' : 'Send parent verification code'}
                </button>
              </div>

              {challengeToken && (
                <div className="space-y-3 rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] p-4">
                  <p className="text-sm text-[#344B5E]">
                    {deliveryMode === 'email' ? (
                      <>
                        A 6-digit verification code has been sent to{' '}
                        <strong className="font-semibold text-[#0F2537]">{parentEmail}</strong>.
                      </>
                    ) : (
                      <>
                        Verification challenge created for{' '}
                        <strong className="font-semibold text-[#0F2537]">{parentEmail}</strong>.
                        {previewCode && (
                          <>
                            {' '}Preview mode code:{' '}
                            <span className="font-mono text-base font-bold tracking-widest text-[#0D6E6E]">
                              {previewCode}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </p>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label htmlFor="vpc-code-input" className="block text-xs font-semibold text-[#0F2537]">
                        Enter 6-digit verification code
                      </label>
                      <input
                        id="vpc-code-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) =>
                          setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="123456"
                        className="mt-1 min-h-[44px] w-full max-w-[200px] rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 font-mono text-base font-semibold tracking-widest text-[#0F2537]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={vpcBusy || verificationCode.length !== 6 || !parentAffirmed}
                      onClick={() => void handleVerifyParentalCode()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0D6E6E] px-5 text-sm font-semibold text-white hover:bg-[#095555] disabled:bg-[#C2D9D3] disabled:text-[#5B7083] disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {vpcBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      )}
                      Verify parent consent
                    </button>
                  </div>

                  <label className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-[#344B5E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={parentAffirmed}
                      onChange={(e) => setParentAffirmed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#94A3B8] accent-[#0D6E6E]"
                    />
                    <span>
                      I confirm that I am the parent or lawful guardian of this minor, I have reviewed the GharCare Privacy Policy, and I authorize creation of this tracking-free account.
                    </span>
                  </label>
                </div>
              )}

              {vpcError && (
                <p role="alert" className="text-sm font-medium text-[#D14338]">
                  {vpcError}
                </p>
              )}
            </div>
          ) : (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-[#B7E1DC] bg-[#E6F5F3] px-4 py-3 text-sm font-medium text-[#0D6E6E]"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                Verifiable parental consent completed for{' '}
                <strong>{parentName}</strong> ({parentEmail}). Tracking and non-essential analytics remain permanently off.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Role Selection */}
      <div className="mt-6">
        <p className="text-sm font-medium text-[#0F2537]">
          How will you use GharCare? <span className="text-[#D14338]">*</span>
        </p>
        <div className="mt-2.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setChosenRole('patient')}
            aria-pressed={chosenRole === 'patient'}
            className={`flex flex-col items-start rounded-xl border-2 p-4 sm:p-5 text-left transition-colors cursor-pointer ${
              chosenRole === 'patient'
                ? 'border-[#0D6E6E] bg-[#E6F5F3]'
                : 'border-[#DCEAE6] bg-[#F4FAF8] hover:border-[#94A3B8]'
            }`}
          >
            <UserCheck className="h-5 w-5 text-[#0D6E6E]" strokeWidth={1.9} aria-hidden="true" />
            <span className="mt-3 font-display text-lg font-semibold text-[#0F2537]">
              I am a Patient
            </span>
            <span className="mt-1.5 text-sm leading-relaxed text-[#344B5E]">
              Manage your own discharge summary, daily checklist, Food Guide, 2 AM Drill, and invite family caregivers with a one-time code.
            </span>
          </button>

          <button
            type="button"
            onClick={() => setChosenRole('caregiver')}
            aria-pressed={chosenRole === 'caregiver'}
            className={`flex flex-col items-start rounded-xl border-2 p-4 sm:p-5 text-left transition-colors cursor-pointer ${
              chosenRole === 'caregiver'
                ? 'border-[#0D6E6E] bg-[#E6F5F3]'
                : 'border-[#DCEAE6] bg-[#F4FAF8] hover:border-[#94A3B8]'
            }`}
          >
            <Users className="h-5 w-5 text-[#0D6E6E]" strokeWidth={1.9} aria-hidden="true" />
            <span className="mt-3 font-display text-lg font-semibold text-[#0F2537]">
              I am a Caregiver
            </span>
            <span className="mt-1.5 text-sm leading-relaxed text-[#344B5E]">
              Enter an 8-character invite code from a patient to view and support their care plan, notes, and contacts.
            </span>
          </button>
        </div>
      </div>

      {/* Explicit Unchecked Consent Checkbox */}
      <div className="mt-6 rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-4">
        <label className="flex items-start gap-3 text-sm leading-relaxed text-[#344B5E] cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 rounded border-[#94A3B8] accent-[#0D6E6E]"
          />
          <span>
            I have read and agree to the GharCare{' '}
            {onNavigate ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="font-semibold text-[#0D6E6E] underline underline-offset-2 hover:text-[#0D6E6E] cursor-pointer"
                >
                  Privacy Policy
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="font-semibold text-[#0D6E6E] underline underline-offset-2 hover:text-[#0D6E6E] cursor-pointer"
                >
                  Terms of Service
                </button>
                , and{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('cookie-policy')}
                  className="font-semibold text-[#0D6E6E] underline underline-offset-2 hover:text-[#0D6E6E] cursor-pointer"
                >
                  Cookie Policy
                </button>
              </>
            ) : (
              'Privacy Policy, Terms of Service, and Cookie Policy'
            )}
            , and I explicitly consent to processing my health-care organization data strictly to provide my private care workspace. You may withdraw consent, export your data, or delete your account at any time in Privacy &amp; Data Controls.
          </span>
        </label>
      </div>

      {error && (
        <div className="mt-5">
          <ErrorState message={error} compact />
        </div>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#5B7083]">
          {!dobValid
            ? 'Enter your date of birth to continue.'
            : isMinor && !parentVerified
              ? 'Complete verifiable parental consent above to unlock account creation.'
              : !chosenRole
                ? 'Select Patient or Caregiver.'
                : !consentChecked
                  ? 'Check the explicit consent box above to proceed.'
                  : 'Ready to create your private workspace.'}
        </p>

        <button
          type="button"
          disabled={!canContinue}
          onClick={handleContinue}
          className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0F2537] px-7 text-base font-semibold text-white hover:bg-[#0D6E6E] disabled:bg-[#C2D9D3] disabled:text-[#5B7083] disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />
          ) : null}
          {loading ? 'Setting up account...' : 'Create private account'}
          {!loading && <ArrowRight className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}

interface RedeemInviteFormProps {
  loading: boolean;
  error: string | null;
  success: string | null;
  onRedeem: (code: string) => void;
}

export function RedeemInviteForm({
  loading,
  error,
  success,
  onRedeem,
}: RedeemInviteFormProps) {
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRedeem(code);
  };

  return (
    <section className="mx-auto max-w-2xl rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-8">
      <div className="flex items-start gap-3">
        <KeyRound
          className="mt-0.5 h-6 w-6 shrink-0 text-[#0D6E6E]"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F2537]">
            Link to a patient with an invite code
          </h2>
          <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#344B5E]">
            Ask the patient to open the <strong>Caregiver</strong> page in their GharCare account and generate an 8-character invite code.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="invite-code-input" className="sr-only">
          8-character invite code
        </label>
        <input
          id="invite-code-input"
          type="text"
          maxLength={10}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. GH7K9M2P"
          autoComplete="off"
          className="min-h-[50px] min-w-0 flex-1 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-4 font-mono text-lg sm:text-xl font-semibold tracking-widest uppercase text-[#0F2537] placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-[#7A8790]"
        />
        <button
          type="submit"
          disabled={loading || code.trim().length < 8}
          className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0D6E6E] px-6 text-base font-semibold text-white hover:bg-[#095555] disabled:bg-[#C2D9D3] disabled:text-[#5B7083] disabled:cursor-not-allowed whitespace-nowrap transition-colors cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />
          ) : null}
          {loading ? 'Linking...' : 'Link Patient'}
          {!loading && <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />}
        </button>
      </form>

      {error && (
        <div className="mt-4">
          <ErrorState message={error} compact />
        </div>
      )}
      {success && (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-lg border border-[#B7E1DC] bg-[#E6F5F3] px-4 py-3 text-[0.95rem] font-semibold text-[#0D6E6E]"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}
    </section>
  );
}
