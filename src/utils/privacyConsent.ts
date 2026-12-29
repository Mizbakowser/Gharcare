import { auth } from '../firebase';
import type {
  GrievanceCategory,
  PrivacyRegion,
  UserProfile,
} from '../types/gharcare';

export const CONSENT_POLICY_VERSION = '2026-01-v1';
export const COOKIE_CONSENT_STORAGE_KEY = 'gharcare_cookie_consent_v1';
export const GRIEVANCE_OFFICER_EMAIL = 'privacy-grievance@gharcare.example';

export interface CookieConsentPreferences {
  version: string;
  decisionMade: boolean;
  essential: true;
  analytics: boolean;
  personalization: boolean;
  updatedAtIso: string;
}

export const REGION_AGE_THRESHOLDS: Record<PrivacyRegion, number> = {
  IN: 18, // India Digital Personal Data Protection (DPDP) Act
  EU: 16, // EU GDPR-K default digital age of consent
  US: 13, // US COPPA
  OTHER: 16, // Conservative international standard
};

export const REGION_OPTIONS: Array<{
  id: PrivacyRegion;
  label: string;
  framework: string;
  minAge: number;
}> = [
  {
    id: 'IN',
    label: 'India',
    framework: 'DPDP Act (Parental consent required under 18)',
    minAge: 18,
  },
  {
    id: 'EU',
    label: 'European Union / EEA',
    framework: 'GDPR & GDPR-K (Parental consent required under 16)',
    minAge: 16,
  },
  {
    id: 'US',
    label: 'United States',
    framework: 'COPPA & CCPA (Parental consent required under 13)',
    minAge: 13,
  },
  {
    id: 'OTHER',
    label: 'Other region',
    framework: 'Global privacy standard (Parental consent required under 16)',
    minAge: 16,
  },
];

export function calculateAgeFromDob(dob: string, referenceDate = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const [yearStr, monthStr, dayStr] = dob.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  const birthDate = new Date(Date.UTC(year, month - 1, day));
  if (
    birthDate.getUTCFullYear() !== year ||
    birthDate.getUTCMonth() !== month - 1 ||
    birthDate.getUTCDate() !== day
  ) {
    return null;
  }
  if (year < 1900 || birthDate.getTime() > referenceDate.getTime()) {
    return null;
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}

export function isMinorForRegion(dob: string, region: PrivacyRegion): boolean {
  const age = calculateAgeFromDob(dob);
  if (age === null) return false;
  return age < REGION_AGE_THRESHOLDS[region];
}

export function getAgeRequirementSummary(region: PrivacyRegion): string {
  const option = REGION_OPTIONS.find((item) => item.id === region) ?? REGION_OPTIONS[0];
  return `${option.label}: ${option.framework}`;
}

export function getDefaultCookieConsent(): CookieConsentPreferences {
  return {
    version: CONSENT_POLICY_VERSION,
    decisionMade: false,
    essential: true,
    analytics: false,
    personalization: false,
    updatedAtIso: '',
  };
}

export function loadCookieConsent(): CookieConsentPreferences {
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return getDefaultCookieConsent();
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    return {
      version: typeof parsed.version === 'string' ? parsed.version : CONSENT_POLICY_VERSION,
      decisionMade: Boolean(parsed.decisionMade),
      essential: true,
      analytics: Boolean(parsed.analytics),
      personalization: Boolean(parsed.personalization),
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : '',
    };
  } catch {
    return getDefaultCookieConsent();
  }
}

export function saveCookieConsent(
  prefs: Omit<CookieConsentPreferences, 'essential' | 'version' | 'updatedAtIso'>
): CookieConsentPreferences {
  const record: CookieConsentPreferences = {
    version: CONSENT_POLICY_VERSION,
    decisionMade: prefs.decisionMade,
    essential: true,
    analytics: Boolean(prefs.analytics),
    personalization: Boolean(prefs.personalization),
    updatedAtIso: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota / private-browsing errors
  }
  return record;
}

/**
 * Gate for any non-essential scripts, analytics, or behavioral tracking.
 * Strictly blocked until explicit consent is granted AND never allowed for minor accounts
 * or accounts that have withdrawn consent.
 */
export function canRunNonEssentialScripts(
  cookieConsent: CookieConsentPreferences,
  userProfile: UserProfile | null
): boolean {
  if (!cookieConsent.decisionMade || !cookieConsent.analytics) {
    return false;
  }
  if (userProfile?.isMinor || userProfile?.trackingDisabled) {
    return false;
  }
  if (userProfile && userProfile.consentAccepted === false) {
    return false;
  }
  return true;
}

export interface ParentalConsentChallengeResponse {
  challengeToken: string;
  expiresAtMs: number;
  deliveryMode: 'email' | 'preview-sandbox';
  previewVerificationCode?: string;
}

export interface ParentalConsentVerifiedResponse {
  verified: true;
  parentEmail: string;
  parentName: string;
  verifiedAtIso: string;
}

export async function requestParentalConsentChallenge(payload: {
  region: PrivacyRegion;
  dateOfBirth: string;
  childDisplayName: string;
  parentName: string;
  parentEmail: string;
}): Promise<ParentalConsentChallengeResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to start parental consent verification.');
  }
  const idToken = await user.getIdToken();
  const response = await fetch('/api/parental-consent/request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    challengeToken?: string;
    expiresAtMs?: number;
    deliveryMode?: 'email' | 'preview-sandbox';
    previewVerificationCode?: string;
  };
  if (!response.ok || !data.challengeToken) {
    throw new Error(
      data.error || 'Could not initiate parental consent verification right now.'
    );
  }
  return {
    challengeToken: data.challengeToken,
    expiresAtMs: data.expiresAtMs ?? Date.now() + 15 * 60 * 1000,
    deliveryMode: data.deliveryMode === 'email' ? 'email' : 'preview-sandbox',
    previewVerificationCode: data.previewVerificationCode,
  };
}

export async function verifyParentalConsentChallenge(payload: {
  challengeToken: string;
  verificationCode: string;
  parentEmail: string;
}): Promise<ParentalConsentVerifiedResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to verify parental consent.');
  }
  const idToken = await user.getIdToken();
  const response = await fetch('/api/parental-consent/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      ...payload,
      parentAffirmed: true,
    }),
  });
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    verified?: boolean;
    parentEmail?: string;
    parentName?: string;
    verifiedAtIso?: string;
  };
  if (!response.ok || !data.verified) {
    throw new Error(
      data.error || 'Could not verify the parental consent code. Please try again.'
    );
  }
  return {
    verified: true,
    parentEmail: data.parentEmail || payload.parentEmail,
    parentName: data.parentName || '',
    verifiedAtIso: data.verifiedAtIso || new Date().toISOString(),
  };
}

export interface GrievanceSubmissionReceipt {
  received: true;
  referenceId: string;
  submittedAtIso: string;
  slaSummary: string;
}

export async function submitGrievanceApi(payload: {
  fullName: string;
  email: string;
  region: PrivacyRegion;
  category: GrievanceCategory;
  details: string;
}): Promise<GrievanceSubmissionReceipt> {
  const response = await fetch('/api/grievance', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...payload,
      acknowledged: true,
    }),
  });
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    received?: boolean;
    referenceId?: string;
    submittedAtIso?: string;
    slaSummary?: string;
  };
  if (!response.ok || !data.referenceId) {
    throw new Error(
      data.error || 'Could not submit your privacy grievance right now. Please try again.'
    );
  }
  return {
    received: true,
    referenceId: data.referenceId,
    submittedAtIso: data.submittedAtIso || new Date().toISOString(),
    slaSummary:
      data.slaSummary ||
      'Acknowledgement within 48 hours; substantive resolution within 30 days.',
  };
}
