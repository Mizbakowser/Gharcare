import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteUser, reauthenticateWithPopup, type User } from 'firebase/auth';
import { db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  COOKIE_CONSENT_STORAGE_KEY,
  CONSENT_POLICY_VERSION,
} from './privacyConsent';
import { STORAGE_KEYS } from './storage';
import type {
  AskBeforeLeavingCategory,
  AskBeforeLeavingItem,
  CareAlert,
  CaregiverLinkRecord,
  CaregiverNote,
  DischargeSummary,
  DrillSavedAnswer,
  DrillSessionRecord,
  EmergencyContact,
  FollowUpReminderItem,
  GrievanceCategory,
  GrievanceRecord,
  HomeNurseCareType,
  HomeNurseLanguage,
  HomeNurseRequestRecord,
  HomeNurseRequestStatus,
  InviteRecord,
  LinkedCaregiverRecord,
  MedicineReminderItem,
  ParentalConsentStatus,
  PrivacyRegion,
  ReminderLogEntry,
  ReminderScheduleRecord,
  TextScale,
  UploadSourceType,
  UserProfile,
  UserRole,
} from '../types/gharcare';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateInviteCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return code;
}

export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function safeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `${fallbackPrefix}_${Date.now()}`;
}

export interface AccountOnboardingCompliance {
  region: PrivacyRegion;
  dateOfBirth: string;
  isMinor: boolean;
  parentalConsentStatus: ParentalConsentStatus;
  parentName?: string;
  parentEmail?: string;
  consentAccepted: boolean;
  analyticsConsent?: boolean;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const region: PrivacyRegion =
      data.region === 'IN' ||
      data.region === 'EU' ||
      data.region === 'US' ||
      data.region === 'OTHER'
        ? data.region
        : 'IN';
    const parentalConsentStatus: ParentalConsentStatus =
      data.parentalConsentStatus === 'verified' ||
      data.parentalConsentStatus === 'pending' ||
      data.parentalConsentStatus === 'not-required'
        ? data.parentalConsentStatus
        : 'not-required';
    const isMinor = Boolean(data.isMinor);
    const trackingDisabled = isMinor ? true : Boolean(data.trackingDisabled);
    const analyticsConsent = isMinor || trackingDisabled ? false : Boolean(data.analyticsConsent);

    return {
      uid: String(data.uid),
      role: data.role === 'caregiver' ? 'caregiver' : 'patient',
      displayName: String(data.displayName || 'GharCare User'),
      email: String(data.email || ''),
      region,
      dateOfBirth: typeof data.dateOfBirth === 'string' ? data.dateOfBirth : undefined,
      isMinor,
      parentalConsentStatus,
      parentName: typeof data.parentName === 'string' ? data.parentName : undefined,
      parentEmail: typeof data.parentEmail === 'string' ? data.parentEmail : undefined,
      consentAccepted:
        typeof data.consentAccepted === 'boolean' ? data.consentAccepted : true,
      consentVersion:
        typeof data.consentVersion === 'string'
          ? data.consentVersion
          : CONSENT_POLICY_VERSION,
      consentUpdatedAtMs:
        data.consentUpdatedAt instanceof Timestamp
          ? data.consentUpdatedAt.toMillis()
          : undefined,
      consentWithdrawnAtMs:
        data.consentWithdrawnAt instanceof Timestamp
          ? data.consentWithdrawnAt.toMillis()
          : undefined,
      trackingDisabled,
      analyticsConsent,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserAccount(
  user: User,
  role: UserRole,
  preferredName?: string,
  compliance?: AccountOnboardingCompliance
): Promise<UserProfile> {
  const uid = user.uid;
  const displayName = (
    preferredName?.trim() ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'GharCare User'
  ).slice(0, 120);
  const email = (user.email || '').slice(0, 254);

  const region: PrivacyRegion = compliance?.region ?? 'IN';
  const isMinor = Boolean(compliance?.isMinor);
  const parentalConsentStatus: ParentalConsentStatus = isMinor
    ? compliance?.parentalConsentStatus === 'verified'
      ? 'verified'
      : 'pending'
    : 'not-required';

  if (isMinor && parentalConsentStatus !== 'verified') {
    throw new Error(
      'Verifiable parental consent must be completed before creating an account for a minor.'
    );
  }
  if (compliance && !compliance.consentAccepted) {
    throw new Error(
      'Please review and accept the Privacy Policy and Terms of Service to continue.'
    );
  }

  // Minors always have behavioral tracking and non-essential analytics permanently disabled
  const trackingDisabled = isMinor ? true : !compliance?.analyticsConsent;
  const analyticsConsent = isMinor ? false : Boolean(compliance?.analyticsConsent);

  const userDocPayload: Record<string, unknown> = {
    uid,
    role,
    displayName,
    email,
    region,
    isMinor,
    parentalConsentStatus,
    consentAccepted: true,
    consentVersion: CONSENT_POLICY_VERSION,
    consentUpdatedAt: serverTimestamp(),
    trackingDisabled,
    analyticsConsent,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (compliance?.dateOfBirth && /^\d{4}-\d{2}-\d{2}$/.test(compliance.dateOfBirth)) {
    userDocPayload.dateOfBirth = compliance.dateOfBirth;
  }
  if (isMinor && compliance?.parentName) {
    userDocPayload.parentName = compliance.parentName.trim().slice(0, 120);
  }
  if (isMinor && compliance?.parentEmail) {
    userDocPayload.parentEmail = compliance.parentEmail.trim().toLowerCase().slice(0, 254);
    userDocPayload.parentalConsentVerifiedAt = serverTimestamp();
  }

  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid), userDocPayload);

    if (role === 'patient') {
      batch.set(doc(db, 'patients', uid), {
        ownerId: uid,
        displayName,
        textScale: 'large',
        activeSummaryId: '',
        checkedTaskIds: [],
        checkedShiftIds: [],
        doctorQuestions: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      uid,
      role,
      displayName,
      email,
      region,
      dateOfBirth: compliance?.dateOfBirth,
      isMinor,
      parentalConsentStatus,
      parentName: isMinor ? compliance?.parentName : undefined,
      parentEmail: isMinor ? compliance?.parentEmail : undefined,
      consentAccepted: true,
      consentVersion: CONSENT_POLICY_VERSION,
      consentUpdatedAtMs: Date.now(),
      trackingDisabled,
      analyticsConsent,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDisplayName(
  uid: string,
  role: UserRole,
  nextName: string
): Promise<string> {
  const safeName = nextName.trim().slice(0, 120);
  if (!safeName) {
    throw new Error('Please enter a valid display name.');
  }
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
    if (role === 'patient') {
      const patientSnap = await getDoc(doc(db, 'patients', uid));
      if (patientSnap.exists()) {
        batch.update(doc(db, 'patients', uid), {
          displayName: safeName,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
    return safeName;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface PatientWorkspaceSnapshot {
  displayName: string;
  textScale: TextScale;
  activeSummaryId: string;
  checkedTaskIds: string[];
  checkedShiftIds: string[];
  doctorQuestions: string[];
  lastQuizScore: number | null;
  lastQuizTotal: number | null;
}

export async function fetchPatientWorkspace(
  patientId: string
): Promise<PatientWorkspaceSnapshot | null> {
  const path = `patients/${patientId}`;
  try {
    const snap = await getDoc(doc(db, 'patients', patientId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      displayName: String(data.displayName || 'Patient'),
      textScale:
        data.textScale === 'standard' || data.textScale === 'xlarge'
          ? data.textScale
          : 'large',
      activeSummaryId: String(data.activeSummaryId || ''),
      checkedTaskIds: Array.isArray(data.checkedTaskIds)
        ? data.checkedTaskIds.slice(0, 200).map(String)
        : [],
      checkedShiftIds: Array.isArray(data.checkedShiftIds)
        ? data.checkedShiftIds.slice(0, 50).map(String)
        : [],
      doctorQuestions: Array.isArray(data.doctorQuestions)
        ? data.doctorQuestions.slice(0, 30).map(String)
        : [],
      lastQuizScore:
        typeof data.lastQuizScore === 'number' ? data.lastQuizScore : null,
      lastQuizTotal:
        typeof data.lastQuizTotal === 'number' ? data.lastQuizTotal : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
export async function ensurePatientWorkspace(
  patientId: string,
  displayName: string
): Promise<PatientWorkspaceSnapshot> {
  const existing = await fetchPatientWorkspace(patientId);
  if (existing) return existing;

  const safeName = (displayName.trim() || 'Patient').slice(0, 120);
  const path = `patients/${patientId}`;
  try {
    await setDoc(doc(db, 'patients', patientId), {
      ownerId: patientId,
      displayName: safeName,
      textScale: 'large',
      activeSummaryId: '',
      checkedTaskIds: [],
      checkedShiftIds: [],
      doctorQuestions: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      displayName: safeName,
      textScale: 'large',
      activeSummaryId: '',
      checkedTaskIds: [],
      checkedShiftIds: [],
      doctorQuestions: [],
      lastQuizScore: null,
      lastQuizTotal: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
export async function updatePatientFields(
  patientId: string,
  fields: Partial<{
    displayName: string;
    textScale: TextScale;
    activeSummaryId: string;
    checkedTaskIds: string[];
    checkedShiftIds: string[];
    doctorQuestions: string[];
    lastQuizScore: number;
    lastQuizTotal: number;
  }>
): Promise<void> {
  const path = `patients/${patientId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizeSummaryPayload(
  patientId: string,
  createdBy: string,
  summary: DischargeSummary,
  sourceType: UploadSourceType,
  meta: {
    fileName?: string;
    fileSizeBytes?: number;
    mimeType?: string;
    imagePreviewDataUrl?: string;
  }
) {
  const rawFileSize = meta.fileSizeBytes ?? summary.fileSizeBytes ?? 0;
  const boundedFileSize = Number.isFinite(rawFileSize)
    ? Math.min(Math.max(0, Math.round(rawFileSize)), 5242880)
    : 0;
  const rawPreview = meta.imagePreviewDataUrl ?? summary.imagePreviewDataUrl ?? '';
  const safePreview =
    rawPreview.length <= 220000 &&
    /^data:image\/(jpeg|png|webp);base64,/.test(rawPreview)
      ? rawPreview
      : '';

  const stripUndefined = <T,>(items: T[]): T[] =>
    JSON.parse(JSON.stringify(items)) as T[];

  return {
    patientId,
    createdBy,
    sourceType,
    fileName: (meta.fileName ?? summary.fileName ?? '').slice(0, 180),
    fileSizeBytes: boundedFileSize,
    mimeType: (meta.mimeType ?? summary.mimeType ?? '').slice(0, 100),
    imagePreviewDataUrl: safePreview,
    isSample: Boolean(summary.isSample),
    patientName: (summary.patientName?.trim() || 'Discharge Summary').slice(0, 120),
    ageOrNote: (summary.ageOrNote || '').slice(0, 160),
    hospitalName: (summary.hospitalName || '').slice(0, 160),
    dischargeDate: (summary.dischargeDate || '').slice(0, 64),
    reasonForStay: (summary.reasonForStay || '').slice(0, 240),
    plainOverview: (summary.plainOverview || '').slice(0, 2000),
    rawText: (summary.rawText || '').slice(0, 100000),
    medications: stripUndefined(summary.medications.slice(0, 40)),
    dailyTasks: stripUndefined(summary.dailyTasks.slice(0, 40)),
    followUps: stripUndefined(summary.followUps.slice(0, 15)),
    warningSigns: stripUndefined(summary.warningSigns.slice(0, 30)),
    glossary: stripUndefined(summary.glossary.slice(0, 40)),
    quizQuestions: stripUndefined(summary.quizQuestions.slice(0, 20)),
    dietAndActivity: summary.dietAndActivity.slice(0, 25).map((s) => s.slice(0, 500)),
    restrictions: stripUndefined((summary.restrictions ?? []).slice(0, 25)),
    shiftChecklist: stripUndefined(summary.shiftChecklist.slice(0, 25)),
  };
}

export async function saveSummaryToFirestore(
  patientId: string,
  createdBy: string,
  summary: DischargeSummary,
  sourceType: UploadSourceType,
  meta: {
    fileName?: string;
    fileSizeBytes?: number;
    mimeType?: string;
    imagePreviewDataUrl?: string;
  } = {}
): Promise<DischargeSummary> {
  const summaryId = safeId(summary.id, 'sum');
  const path = `patients/${patientId}/summaries/${summaryId}`;
  const payload = sanitizeSummaryPayload(patientId, createdBy, summary, sourceType, meta);

  try {
    const summaryRef = doc(db, 'patients', patientId, 'summaries', summaryId);
    const existingSnap = await getDoc(summaryRef);
    const batch = writeBatch(db);

    if (existingSnap.exists()) {
      const {
        patientId: _patientId,
        createdBy: _createdBy,
        sourceType: _sourceType,
        ...mutablePayload
      } = payload;
      void _patientId;
      void _createdBy;
      void _sourceType;
      batch.update(summaryRef, {
        ...mutablePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(summaryRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'patients', patientId), {
      activeSummaryId: summaryId,
      checkedTaskIds: [],
      checkedShiftIds: [],
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const nowMs = Date.now();
    return {
      ...summary,
      id: summaryId,
      sourceType: payload.sourceType,
      fileName: payload.fileName,
      fileSizeBytes: payload.fileSizeBytes,
      mimeType: payload.mimeType,
      imagePreviewDataUrl: payload.imagePreviewDataUrl,
      createdAtMs: summary.createdAtMs ?? nowMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPatientSummaries(
  patientId: string,
  maxCount = 25
): Promise<DischargeSummary[]> {
  const colPath = `patients/${patientId}/summaries`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'summaries'),
      orderBy('updatedAt', 'desc'),
      limit(Math.min(Math.max(1, maxCount), 40))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToSummary(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function selectActivePatientSummary(
  patientId: string,
  summaryId: string
): Promise<void> {
  const safeSummaryId = safeId(summaryId, 'sum');
  const path = `patients/${patientId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId), {
      activeSummaryId: safeSummaryId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePatientSummary(
  patientId: string,
  summaryId: string
): Promise<void> {
  const safeSummaryId = safeId(summaryId, 'sum');
  const path = `patients/${patientId}/summaries/${safeSummaryId}`;
  try {
    await deleteDoc(doc(db, 'patients', patientId, 'summaries', safeSummaryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateSummaryMedications(
  patientId: string,
  summaryId: string,
  medications: DischargeSummary['medications']
): Promise<void> {
  const safeSummaryId = safeId(summaryId, 'sum');
  const path = `patients/${patientId}/summaries/${safeSummaryId}`;
  const sanitized = JSON.parse(
    JSON.stringify(
      medications.slice(0, 40).map((m) => ({
        ...m,
        supplyRemaining:
          typeof m.supplyRemaining === 'number' && Number.isFinite(m.supplyRemaining)
            ? Math.min(999, Math.max(0, Math.round(m.supplyRemaining)))
            : undefined,
        lowSupplyThreshold:
          typeof m.lowSupplyThreshold === 'number' && Number.isFinite(m.lowSupplyThreshold)
            ? Math.min(99, Math.max(1, Math.round(m.lowSupplyThreshold)))
            : undefined,
        supplyUnit:
          typeof m.supplyUnit === 'string' && m.supplyUnit.trim()
            ? m.supplyUnit.trim().slice(0, 24)
            : undefined,
      }))
    )
  ) as DischargeSummary['medications'];

  try {
    const summaryRef = doc(db, 'patients', patientId, 'summaries', safeSummaryId);
    const snap = await getDoc(summaryRef);
    if (!snap.exists()) return;
    await updateDoc(summaryRef, {
      medications: sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPatientSummary(
  patientId: string,
  summaryId?: string
): Promise<DischargeSummary | null> {
  if (summaryId) {
    const path = `patients/${patientId}/summaries/${summaryId}`;
    try {
      const snap = await getDoc(doc(db, 'patients', patientId, 'summaries', summaryId));
      if (snap.exists()) {
        return mapDocToSummary(snap.id, snap.data());
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  const colPath = `patients/${patientId}/summaries`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'summaries'),
      orderBy('updatedAt', 'desc'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const first = snap.docs[0];
    return mapDocToSummary(first.id, first.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

function mapDocToSummary(id: string, data: Record<string, unknown>): DischargeSummary {
  return {
    id,
    isSample: Boolean(data.isSample),
    sourceType: (data.sourceType as UploadSourceType) || 'pasted-text',
    fileName: typeof data.fileName === 'string' ? data.fileName : '',
    fileSizeBytes: typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : 0,
    mimeType: typeof data.mimeType === 'string' ? data.mimeType : '',
    imagePreviewDataUrl:
      typeof data.imagePreviewDataUrl === 'string' ? data.imagePreviewDataUrl : '',
    patientName: String(data.patientName || 'Discharge Summary'),
    ageOrNote: String(data.ageOrNote || ''),
    hospitalName: String(data.hospitalName || ''),
    dischargeDate: String(data.dischargeDate || ''),
    reasonForStay: String(data.reasonForStay || ''),
    plainOverview: String(data.plainOverview || ''),
    rawText: String(data.rawText || ''),
    medications: Array.isArray(data.medications) ? (data.medications as DischargeSummary['medications']) : [],
    dailyTasks: Array.isArray(data.dailyTasks) ? (data.dailyTasks as DischargeSummary['dailyTasks']) : [],
    followUps: Array.isArray(data.followUps) ? (data.followUps as DischargeSummary['followUps']) : [],
    warningSigns: Array.isArray(data.warningSigns) ? (data.warningSigns as DischargeSummary['warningSigns']) : [],
    glossary: Array.isArray(data.glossary) ? (data.glossary as DischargeSummary['glossary']) : [],
    quizQuestions: Array.isArray(data.quizQuestions) ? (data.quizQuestions as DischargeSummary['quizQuestions']) : [],
    dietAndActivity: Array.isArray(data.dietAndActivity) ? (data.dietAndActivity as string[]) : [],
    restrictions: Array.isArray(data.restrictions)
      ? (data.restrictions as DischargeSummary['restrictions'])
      : undefined,
    shiftChecklist: Array.isArray(data.shiftChecklist) ? (data.shiftChecklist as DischargeSummary['shiftChecklist']) : [],
    contacts: [],
    createdAtMs: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : undefined,
    updatedAtMs: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : undefined,
  };
}

// ---- Family Care Chat Journal & Shift Handovers (patients/{patientId}/notes) ----
function parseNoteIdTimestamp(id: string): number | null {
  const match = /^note_(\d{12,15})_/.exec(id);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 1_600_000_000_000 ? parsed : null;
}

function mapNoteDoc(
  id: string,
  data: Record<string, unknown>
): CaregiverNote {
  const createdAtMs =
    data.createdAt instanceof Timestamp
      ? data.createdAt.toMillis()
      : parseNoteIdTimestamp(id) ?? Date.now();
  const rawCategory = String(data.category || 'Symptoms');
  const category: CaregiverNote['category'] =
    rawCategory === 'Shift Handover' ||
    rawCategory === 'Medicine' ||
    rawCategory === 'Symptoms' ||
    rawCategory === 'Meals & Fluids' ||
    rawCategory === 'Questions'
      ? rawCategory
      : 'Symptoms';
  const rawRole = data.authorRole;
  const authorRole: CaregiverNote['authorRole'] =
    rawRole === 'patient' || rawRole === 'caregiver' ? rawRole : undefined;
  const rawEntryType = data.entryType;
  const entryType: CaregiverNote['entryType'] =
    rawEntryType === 'shift-handover' || rawEntryType === 'care-note'
      ? rawEntryType
      : category === 'Shift Handover'
      ? 'shift-handover'
      : 'care-note';
  const rawShift = data.shiftWindow;
  const shiftWindow: CaregiverNote['shiftWindow'] =
    rawShift === 'Morning' ||
    rawShift === 'Afternoon' ||
    rawShift === 'Evening' ||
    rawShift === 'Night'
      ? rawShift
      : undefined;

  return {
    id,
    author: String(data.authorName || 'Caregiver'),
    authorId: String(data.authorId || ''),
    authorRole,
    entryType,
    shiftWindow,
    category,
    text: String(data.text || ''),
    handoverSummary:
      typeof data.handoverSummary === 'string' && data.handoverSummary.length > 0
        ? data.handoverSummary
        : undefined,
    timestamp: String(data.timestampLabel || ''),
    createdAtMs,
  };
}

export async function fetchPatientNotes(patientId: string): Promise<CaregiverNote[]> {
  const path = `patients/${patientId}/notes`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'notes'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapNoteDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribePatientNotes(
  patientId: string,
  onUpdate: (notes: CaregiverNote[]) => void,
  onError?: (message: string) => void
): () => void {
  const path = `patients/${patientId}/notes`;
  const q = query(
    collection(db, 'patients', patientId, 'notes'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const nextNotes = snapshot.docs.map((d) => mapNoteDoc(d.id, d.data()));
      onUpdate(nextNotes);
    },
    (error) => {
      console.warn(`Family journal subscription error on ${path}:`, error);
      if (onError) {
        onError('Could not sync the family care journal right now. Please check your connection.');
      }
    }
  );
}

export async function addPatientNote(
  patientId: string,
  authorId: string,
  entry: Omit<CaregiverNote, 'id' | 'timestamp' | 'authorId' | 'createdAtMs'>
): Promise<CaregiverNote> {
  const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date();
  const timestampLabel = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const path = `patients/${patientId}/notes/${noteId}`;

  const cleanAuthor = (entry.author || 'Family caregiver').trim().slice(0, 100) || 'Family caregiver';
  const cleanText = entry.text.trim().slice(0, 2000);
  const cleanHandoverSummary = (entry.handoverSummary || '').trim().slice(0, 500);
  const entryType =
    entry.entryType || (entry.category === 'Shift Handover' ? 'shift-handover' : 'care-note');

  const payload: Record<string, unknown> = {
    patientId,
    authorId,
    authorName: cleanAuthor,
    entryType,
    category: entry.category,
    text: cleanText,
    timestampLabel: timestampLabel.slice(0, 60),
    createdAt: serverTimestamp(),
  };

  if (entry.authorRole === 'patient' || entry.authorRole === 'caregiver') {
    payload.authorRole = entry.authorRole;
  }
  if (
    entry.shiftWindow === 'Morning' ||
    entry.shiftWindow === 'Afternoon' ||
    entry.shiftWindow === 'Evening' ||
    entry.shiftWindow === 'Night'
  ) {
    payload.shiftWindow = entry.shiftWindow;
  }
  if (cleanHandoverSummary.length > 0) {
    payload.handoverSummary = cleanHandoverSummary;
  }

  try {
    await setDoc(doc(db, 'patients', patientId, 'notes', noteId), payload);
    return {
      id: noteId,
      author: cleanAuthor,
      authorId,
      authorRole: entry.authorRole,
      entryType,
      shiftWindow: entry.shiftWindow,
      category: entry.category,
      text: cleanText,
      handoverSummary: cleanHandoverSummary || undefined,
      timestamp: timestampLabel,
      createdAtMs: now.getTime(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePatientNote(patientId: string, noteId: string): Promise<void> {
  const path = `patients/${patientId}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'patients', patientId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Contacts ----
export async function fetchPatientContacts(patientId: string): Promise<EmergencyContact[]> {
  const path = `patients/${patientId}/contacts`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'contacts'),
      orderBy('createdAt', 'asc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        role: String(data.role || ''),
        phone: String(data.phone || ''),
        notes: String(data.notes || ''),
        createdBy: String(data.createdBy || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPatientContact(
  patientId: string,
  createdBy: string,
  entry: Omit<EmergencyContact, 'id' | 'createdBy'>
): Promise<EmergencyContact> {
  const contactId = `contact_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `patients/${patientId}/contacts/${contactId}`;
  try {
    await setDoc(doc(db, 'patients', patientId, 'contacts', contactId), {
      patientId,
      createdBy,
      name: entry.name.slice(0, 120),
      role: (entry.role || 'Contact').slice(0, 120),
      phone: entry.phone.slice(0, 40),
      notes: (entry.notes || '').slice(0, 200),
      createdAt: serverTimestamp(),
    });
    return {
      id: contactId,
      name: entry.name.slice(0, 120),
      role: (entry.role || 'Contact').slice(0, 120),
      phone: entry.phone.slice(0, 40),
      notes: (entry.notes || '').slice(0, 200),
      createdBy,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePatientContact(patientId: string, contactId: string): Promise<void> {
  const path = `patients/${patientId}/contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'patients', patientId, 'contacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Neutral In-App Problem Reports & Caregiver Alerts ----
export function subscribePatientAlerts(
  patientId: string,
  onUpdate: (alerts: CareAlert[]) => void,
  onError?: (message: string) => void
): () => void {
  const path = `patients/${patientId}/alerts`;
  const q = query(
    collection(db, 'patients', patientId, 'alerts'),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const alerts: CareAlert[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          patientId: String(data.patientId || patientId),
          reportedBy: String(data.reportedBy || ''),
          reportedByName: String(data.reportedByName || 'Patient'),
          reportedItem: String(data.reportedItem || 'Something else'),
          sourceLine: String(data.sourceLine || ''),
          details: String(data.details || ''),
          acknowledged: Boolean(data.acknowledged),
          acknowledgedBy:
            typeof data.acknowledgedBy === 'string' ? data.acknowledgedBy : undefined,
          createdAtMs: ts,
        };
      });
      onUpdate(alerts);
    },
    (error) => {
      console.warn(`Alert subscription error on ${path}:`, error);
      if (onError) {
        onError('Could not load in-app alerts right now. Please check your connection and refresh.');
      }
    }
  );
}

export async function createPatientAlert(
  patientId: string,
  reportedBy: string,
  reportedByName: string,
  entry: {
    reportedItem: string;
    sourceLine: string;
    details: string;
  }
): Promise<CareAlert> {
  const alertId = `alert_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `patients/${patientId}/alerts/${alertId}`;
  const payload = {
    patientId,
    reportedBy,
    reportedByName: (reportedByName || 'Patient').slice(0, 120),
    reportedItem: (entry.reportedItem || 'Something else').slice(0, 300),
    sourceLine: (entry.sourceLine || '').slice(0, 600),
    details: (entry.details || '').slice(0, 500),
    acknowledged: false,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'patients', patientId, 'alerts', alertId), payload);
    return {
      id: alertId,
      patientId,
      reportedBy,
      reportedByName: payload.reportedByName,
      reportedItem: payload.reportedItem,
      sourceLine: payload.sourceLine,
      details: payload.details,
      acknowledged: false,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acknowledgePatientAlert(
  patientId: string,
  alertId: string,
  acknowledgedBy: string
): Promise<void> {
  const path = `patients/${patientId}/alerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId, 'alerts', alertId), {
      acknowledged: true,
      acknowledgedBy,
      acknowledgedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Ask Before You Leave (persistent doctor-clarification list) ----
export async function fetchAskBeforeLeavingItems(
  patientId: string
): Promise<AskBeforeLeavingItem[]> {
  const path = `patients/${patientId}/askBeforeLeaving`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'askBeforeLeaving'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs =
        data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      const clarifiedAtMs =
        data.clarifiedAt instanceof Timestamp ? data.clarifiedAt.toMillis() : undefined;
      return {
        id: d.id,
        patientId: String(data.patientId || patientId),
        summaryId: String(data.summaryId || ''),
        category:
          (data.category as AskBeforeLeavingCategory) || 'clarification-needed',
        question: String(data.question || ''),
        sourceLine: String(data.sourceLine || ''),
        status: data.status === 'clarified' ? 'clarified' : 'unresolved',
        createdBy: String(data.createdBy || ''),
        createdByName: String(data.createdByName || 'Caregiver'),
        clarifiedNote:
          typeof data.clarifiedNote === 'string' ? data.clarifiedNote : undefined,
        clarifiedBy:
          typeof data.clarifiedBy === 'string' ? data.clarifiedBy : undefined,
        clarifiedByName:
          typeof data.clarifiedByName === 'string' ? data.clarifiedByName : undefined,
        clarifiedAtMs,
        createdAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAskBeforeLeavingItem(
  patientId: string,
  createdBy: string,
  createdByName: string,
  entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }
): Promise<AskBeforeLeavingItem> {
  const itemId = `ask_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `patients/${patientId}/askBeforeLeaving/${itemId}`;
  const cleanSummaryId = (entry.summaryId || 'summary').slice(0, 128);
  const cleanQuestion = entry.question.trim().slice(0, 300);
  const cleanSourceLine = entry.sourceLine.trim().slice(0, 600);
  const cleanName = (createdByName || 'Caregiver').trim().slice(0, 120) || 'Caregiver';

  try {
    await setDoc(doc(db, 'patients', patientId, 'askBeforeLeaving', itemId), {
      patientId,
      summaryId: cleanSummaryId,
      category: entry.category,
      question: cleanQuestion,
      sourceLine: cleanSourceLine,
      status: 'unresolved',
      createdBy,
      createdByName: cleanName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: itemId,
      patientId,
      summaryId: cleanSummaryId,
      category: entry.category,
      question: cleanQuestion,
      sourceLine: cleanSourceLine,
      status: 'unresolved',
      createdBy,
      createdByName: cleanName,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clarifyAskBeforeLeavingItem(
  patientId: string,
  itemId: string,
  clarifiedBy: string,
  clarifiedByName: string,
  clarifiedNote: string
): Promise<void> {
  const path = `patients/${patientId}/askBeforeLeaving/${itemId}`;
  const cleanNote = clarifiedNote.trim().slice(0, 400);
  if (!cleanNote) {
    throw new Error('Please enter what the doctor confirmed before marking this clarified.');
  }
  const cleanName = (clarifiedByName || 'Caregiver').trim().slice(0, 120) || 'Caregiver';
  try {
    await updateDoc(doc(db, 'patients', patientId, 'askBeforeLeaving', itemId), {
      status: 'clarified',
      clarifiedNote: cleanNote,
      clarifiedBy,
      clarifiedByName: cleanName,
      clarifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- 2 AM Drill Sessions (saved progress & readiness results) ----
function makeDrillSessionId(userId: string, summaryId: string): string {
  const cleanUser = userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'user';
  const cleanSummary =
    summaryId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'summary';
  return `drill_${cleanUser}_${cleanSummary}`.slice(0, 128);
}

export async function fetchDrillSession(
  patientId: string,
  userId: string,
  summaryId: string
): Promise<DrillSessionRecord | null> {
  const sessionId = makeDrillSessionId(userId, summaryId);
  const path = `patients/${patientId}/drillSessions/${sessionId}`;
  try {
    const snap = await getDoc(doc(db, 'patients', patientId, 'drillSessions', sessionId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const updatedAtMs =
      data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
    const rawAnswers = Array.isArray(data.answers) ? data.answers : [];
    const answers: DrillSavedAnswer[] = rawAnswers.slice(0, 3).map((item) => {
      const a = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        situationId: String(a.situationId || ''),
        kind:
          a.kind === 'warning' || a.kind === 'medicine' || a.kind === 'gap'
            ? a.kind
            : 'gap',
        targetLabel: String(a.targetLabel || ''),
        selectedIndex: typeof a.selectedIndex === 'number' ? a.selectedIndex : 0,
        outcome:
          a.outcome === 'understood' ||
          a.outcome === 'needs-practice' ||
          a.outcome === 'needs-clarification'
            ? a.outcome
            : 'needs-clarification',
        sourceLine: String(a.sourceLine || ''),
        sourceText: String(a.sourceText || ''),
      };
    });

    return {
      id: snap.id,
      patientId: String(data.patientId || patientId),
      summaryId: String(data.summaryId || summaryId),
      userId: String(data.userId || userId),
      language:
        data.language === 'te' || data.language === 'hi' ? data.language : 'en',
      currentIndex:
        typeof data.currentIndex === 'number'
          ? Math.max(0, Math.min(3, Math.round(data.currentIndex)))
          : 0,
      finished: Boolean(data.finished),
      answers,
      updatedAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDrillSession(
  patientId: string,
  userId: string,
  summaryId: string,
  payload: {
    language: 'en' | 'te' | 'hi';
    currentIndex: number;
    finished: boolean;
    answers: DrillSavedAnswer[];
  }
): Promise<DrillSessionRecord> {
  const sessionId = makeDrillSessionId(userId, summaryId);
  const path = `patients/${patientId}/drillSessions/${sessionId}`;
  const cleanSummaryId = (summaryId || 'summary').slice(0, 128);
  const cleanIndex = Number.isFinite(payload.currentIndex)
    ? Math.max(0, Math.min(3, Math.round(payload.currentIndex)))
    : 0;
  const cleanAnswers: DrillSavedAnswer[] = payload.answers.slice(0, 3).map((a) => ({
    situationId: String(a.situationId || '').slice(0, 120),
    kind: a.kind,
    targetLabel: String(a.targetLabel || '').slice(0, 200),
    selectedIndex: Number.isFinite(a.selectedIndex)
      ? Math.max(0, Math.min(2, Math.round(a.selectedIndex)))
      : 0,
    outcome: a.outcome,
    sourceLine: String(a.sourceLine || '').slice(0, 600),
    sourceText: String(a.sourceText || '').slice(0, 600),
  }));

  try {
    const ref = doc(db, 'patients', patientId, 'drillSessions', sessionId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        language: payload.language,
        currentIndex: cleanIndex,
        finished: Boolean(payload.finished),
        answers: cleanAnswers,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        patientId,
        summaryId: cleanSummaryId,
        userId,
        language: payload.language,
        currentIndex: cleanIndex,
        finished: Boolean(payload.finished),
        answers: cleanAnswers,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: sessionId,
      patientId,
      summaryId: cleanSummaryId,
      userId,
      language: payload.language,
      currentIndex: cleanIndex,
      finished: Boolean(payload.finished),
      answers: cleanAnswers,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Demo Home Nurse Requests ----
export async function fetchHomeNurseRequests(
  patientId: string
): Promise<HomeNurseRequestRecord[]> {
  const path = `patients/${patientId}/nurseRequests`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'nurseRequests'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs =
        data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      const updatedAtMs =
        data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : createdAtMs;
      const careType: HomeNurseCareType =
        data.careType === 'wound-dressing' ||
        data.careType === 'injections' ||
        data.careType === 'elderly-care' ||
        data.careType === 'vital-checks'
          ? data.careType
          : 'vital-checks';
      const preferredLanguage: HomeNurseLanguage =
        data.preferredLanguage === 'Telugu' || data.preferredLanguage === 'Hindi'
          ? data.preferredLanguage
          : 'English';
      const status: HomeNurseRequestStatus =
        data.status === 'Accepted' ||
        data.status === 'Completed' ||
        data.status === 'Cancelled'
          ? data.status
          : 'Requested';
      const shareCarePlanConsent = Boolean(data.shareCarePlanConsent);

      return {
        id: d.id,
        patientId: String(data.patientId || patientId),
        createdBy: String(data.createdBy || ''),
        createdByName: String(data.createdByName || 'Family'),
        nurseId: String(data.nurseId || ''),
        nurseName: String(data.nurseName || 'Demo Nurse'),
        careType,
        visitDate: String(data.visitDate || ''),
        visitTime: String(data.visitTime || ''),
        area: String(data.area || ''),
        preferredLanguage,
        notes: String(data.notes || ''),
        shareCarePlanConsent,
        sharedCarePlanSummary: shareCarePlanConsent
          ? String(data.sharedCarePlanSummary || '')
          : '',
        status,
        createdAtMs,
        updatedAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHomeNurseRequest(
  patientId: string,
  createdBy: string,
  createdByName: string,
  payload: {
    nurseId: string;
    nurseName: string;
    careType: HomeNurseCareType;
    visitDate: string;
    visitTime: string;
    area: string;
    preferredLanguage: HomeNurseLanguage;
    notes: string;
    shareCarePlanConsent: boolean;
    sharedCarePlanSummary: string;
  }
): Promise<HomeNurseRequestRecord> {
  const requestId = `nurse_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `patients/${patientId}/nurseRequests/${requestId}`;

  const cleanCreatedByName = (createdByName || 'Family').trim().slice(0, 120) || 'Family';
  const cleanNurseId = safeId(payload.nurseId, 'demo_nurse').slice(0, 64);
  const cleanNurseName = (payload.nurseName || 'Demo Nurse').trim().slice(0, 120) || 'Demo Nurse';
  const cleanVisitDate = payload.visitDate.trim();
  const cleanVisitTime = payload.visitTime.trim().slice(0, 40);
  const cleanArea = payload.area.trim().slice(0, 160);
  const cleanNotes = payload.notes.trim().slice(0, 500);
  const consent = Boolean(payload.shareCarePlanConsent);
  const cleanSharedSummary = consent
    ? payload.sharedCarePlanSummary.trim().slice(0, 2000)
    : '';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanVisitDate)) {
    throw new Error('Please choose a valid visit date.');
  }
  if (!cleanVisitTime) {
    throw new Error('Please select a visit time.');
  }
  if (!cleanArea) {
    throw new Error('Please enter your area or neighborhood.');
  }

  try {
    await setDoc(doc(db, 'patients', patientId, 'nurseRequests', requestId), {
      patientId,
      createdBy,
      createdByName: cleanCreatedByName,
      nurseId: cleanNurseId,
      nurseName: cleanNurseName,
      careType: payload.careType,
      visitDate: cleanVisitDate,
      visitTime: cleanVisitTime,
      area: cleanArea,
      preferredLanguage: payload.preferredLanguage,
      notes: cleanNotes,
      shareCarePlanConsent: consent,
      sharedCarePlanSummary: cleanSharedSummary,
      status: 'Requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: requestId,
      patientId,
      createdBy,
      createdByName: cleanCreatedByName,
      nurseId: cleanNurseId,
      nurseName: cleanNurseName,
      careType: payload.careType,
      visitDate: cleanVisitDate,
      visitTime: cleanVisitTime,
      area: cleanArea,
      preferredLanguage: payload.preferredLanguage,
      notes: cleanNotes,
      shareCarePlanConsent: consent,
      sharedCarePlanSummary: cleanSharedSummary,
      status: 'Requested',
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHomeNurseRequestStatus(
  patientId: string,
  requestId: string,
  status: HomeNurseRequestStatus
): Promise<void> {
  const path = `patients/${patientId}/nurseRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'patients', patientId, 'nurseRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Medicine & Follow-Up Reminders (Confirmed Instructions Only) ----
function makeReminderDocId(summaryId: string): string {
  const clean = summaryId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100) || 'summary';
  return `rem_${clean}`.slice(0, 128);
}

export async function fetchReminderSchedule(
  patientId: string,
  summaryId: string
): Promise<ReminderScheduleRecord | null> {
  const reminderDocId = makeReminderDocId(summaryId);
  const path = `patients/${patientId}/reminders/${reminderDocId}`;
  try {
    const snap = await getDoc(doc(db, 'patients', patientId, 'reminders', reminderDocId));
    if (!snap.exists()) return null;
    const data = snap.data();
    const updatedAtMs =
      data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
    const defaultPre =
      typeof data.defaultPreReminderMinutes === 'number' &&
      Number.isFinite(data.defaultPreReminderMinutes)
        ? Math.max(1, Math.min(120, Math.round(data.defaultPreReminderMinutes)))
        : 10;

    return {
      id: snap.id,
      patientId: String(data.patientId || patientId),
      summaryId: String(data.summaryId || summaryId),
      updatedBy: String(data.updatedBy || ''),
      defaultPreReminderMinutes: defaultPre,
      soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : true,
      medicineReminders: Array.isArray(data.medicineReminders)
        ? (data.medicineReminders as MedicineReminderItem[]).slice(0, 40)
        : [],
      followUpReminders: Array.isArray(data.followUpReminders)
        ? (data.followUpReminders as FollowUpReminderItem[]).slice(0, 15)
        : [],
      dailyLogs: Array.isArray(data.dailyLogs)
        ? (data.dailyLogs as ReminderLogEntry[]).slice(0, 120)
        : [],
      updatedAtMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveReminderSchedule(
  patientId: string,
  updatedBy: string,
  schedule: ReminderScheduleRecord
): Promise<ReminderScheduleRecord> {
  const cleanSummaryId = (schedule.summaryId || 'summary').slice(0, 128);
  const reminderDocId = makeReminderDocId(cleanSummaryId);
  const path = `patients/${patientId}/reminders/${reminderDocId}`;

  const defaultPre = Number.isFinite(schedule.defaultPreReminderMinutes)
    ? Math.max(1, Math.min(120, Math.round(schedule.defaultPreReminderMinutes)))
    : 10;

  const cleanMeds = JSON.parse(
    JSON.stringify(
      schedule.medicineReminders.slice(0, 40).map((m) => ({
        id: String(m.id || '').slice(0, 80),
        medicationId: String(m.medicationId || '').slice(0, 80),
        medicineName: String(m.medicineName || '').slice(0, 120),
        dose: String(m.dose || '').slice(0, 80),
        timingLabel: String(m.timingLabel || '').slice(0, 140),
        sourceLine: String(m.sourceLine || '').slice(0, 300),
        isPrn: Boolean(m.isPrn),
        enabled: Boolean(m.enabled),
        times: Array.isArray(m.times)
          ? m.times.filter((t) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(t)).slice(0, 8)
          : [],
        preReminderMinutes: Number.isFinite(m.preReminderMinutes)
          ? Math.max(1, Math.min(120, Math.round(m.preReminderMinutes)))
          : defaultPre,
      }))
    )
  ) as MedicineReminderItem[];

  const cleanFollowUps = JSON.parse(
    JSON.stringify(
      schedule.followUpReminders.slice(0, 15).map((f) => ({
        id: String(f.id || '').slice(0, 80),
        followUpId: String(f.followUpId || '').slice(0, 80),
        provider: String(f.provider || '').slice(0, 120),
        location: String(f.location || '').slice(0, 140),
        whenText: String(f.whenText || '').slice(0, 140),
        sourceLine: String(f.sourceLine || '').slice(0, 300),
        enabled: Boolean(f.enabled),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(f.date || '')) ? String(f.date) : '',
        time: /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(f.time || '')) ? String(f.time) : '09:00',
        preReminderMinutes: Number.isFinite(f.preReminderMinutes)
          ? Math.max(1, Math.min(120, Math.round(f.preReminderMinutes)))
          : defaultPre,
      }))
    )
  ) as FollowUpReminderItem[];

  const cleanLogs = JSON.parse(
    JSON.stringify(
      schedule.dailyLogs.slice(0, 120).map((l) => {
        const base: Record<string, string> = {
          occurrenceKey: String(l.occurrenceKey || '').slice(0, 160),
          itemId: String(l.itemId || '').slice(0, 80),
          itemType: l.itemType === 'followup' || l.itemType === 'test' ? l.itemType : 'medicine',
          title: String(l.title || '').slice(0, 160),
          scheduledDate: String(l.scheduledDate || '').slice(0, 16),
          scheduledTime: String(l.scheduledTime || '').slice(0, 16),
          phase: l.phase === 'pre' || l.phase === 'snoozed' ? l.phase : 'due',
          status: l.status === 'taken' || l.status === 'skipped' ? l.status : 'snoozed',
          actedAtIso: String(l.actedAtIso || new Date().toISOString()).slice(0, 40),
        };
        if (l.snoozeUntilIso) {
          base.snoozeUntilIso = String(l.snoozeUntilIso).slice(0, 40);
        }
        return base;
      })
    )
  ) as ReminderLogEntry[];

  try {
    const ref = doc(db, 'patients', patientId, 'reminders', reminderDocId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        updatedBy,
        defaultPreReminderMinutes: defaultPre,
        soundEnabled: Boolean(schedule.soundEnabled),
        medicineReminders: cleanMeds,
        followUpReminders: cleanFollowUps,
        dailyLogs: cleanLogs,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        patientId,
        summaryId: cleanSummaryId,
        updatedBy,
        defaultPreReminderMinutes: defaultPre,
        soundEnabled: Boolean(schedule.soundEnabled),
        medicineReminders: cleanMeds,
        followUpReminders: cleanFollowUps,
        dailyLogs: cleanLogs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: reminderDocId,
      patientId,
      summaryId: cleanSummaryId,
      updatedBy,
      defaultPreReminderMinutes: defaultPre,
      soundEnabled: Boolean(schedule.soundEnabled),
      medicineReminders: cleanMeds,
      followUpReminders: cleanFollowUps,
      dailyLogs: cleanLogs,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Invite Codes & Caregiver Linking ----
export async function createInviteCode(
  patientId: string,
  patientName: string
): Promise<InviteRecord> {
  const code = generateInviteCode();
  const expiresAtDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const path = `invites/${code}`;
  try {
    await setDoc(doc(db, 'invites', code), {
      code,
      patientId,
      patientName: patientName.slice(0, 120),
      status: 'active',
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(expiresAtDate),
    });
    return {
      code,
      patientId,
      patientName: patientName.slice(0, 120),
      status: 'active',
      expiresAtMs: expiresAtDate.getTime(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPatientInvites(patientId: string): Promise<InviteRecord[]> {
  const path = 'invites';
  try {
    const q = query(
      collection(db, 'invites'),
      where('patientId', '==', patientId),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const expiresAt = data.expiresAt instanceof Timestamp ? data.expiresAt.toMillis() : 0;
        return {
          code: d.id,
          patientId: String(data.patientId || ''),
          patientName: String(data.patientName || ''),
          status: (data.status as InviteRecord['status']) || 'active',
          expiresAtMs: expiresAt,
          usedByName: typeof data.usedByName === 'string' ? data.usedByName : undefined,
        };
      })
      .sort((a, b) => b.expiresAtMs - a.expiresAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeInviteCode(code: string): Promise<void> {
  const path = `invites/${code}`;
  try {
    await updateDoc(doc(db, 'invites', code), {
      status: 'revoked',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchLinkedCaregivers(
  patientId: string
): Promise<LinkedCaregiverRecord[]> {
  const path = `patients/${patientId}/caregivers`;
  try {
    const q = query(
      collection(db, 'patients', patientId, 'caregivers'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        patientId: String(data.patientId || patientId),
        caregiverId: String(data.caregiverId || d.id),
        caregiverName: String(data.caregiverName || 'Caregiver'),
        inviteCode: String(data.inviteCode || ''),
        status: 'active',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeCaregiverAccess(
  patientId: string,
  caregiverId: string
): Promise<void> {
  const path = `patients/${patientId}/caregivers/${caregiverId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'patients', patientId, 'caregivers', caregiverId));
    batch.delete(doc(db, 'caregiverLinks', `${caregiverId}_${patientId}`));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchLinkedPatientsForCaregiver(
  caregiverId: string
): Promise<CaregiverLinkRecord[]> {
  const path = 'caregiverLinks';
  try {
    const q = query(
      collection(db, 'caregiverLinks'),
      where('caregiverId', '==', caregiverId),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        caregiverId: String(data.caregiverId || caregiverId),
        patientId: String(data.patientId || ''),
        patientName: String(data.patientName || 'Patient'),
        caregiverName: String(data.caregiverName || 'Caregiver'),
        status: 'active',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function redeemInviteCode(
  rawCode: string,
  caregiver: UserProfile
): Promise<CaregiverLinkRecord> {
  const code = normalizeInviteCode(rawCode);
  if (code.length !== 8) {
    throw new Error('Please enter the full 8-character invite code shared by the patient.');
  }

  const inviteRef = doc(db, 'invites', code);
  let inviteSnap;
  try {
    inviteSnap = await getDoc(inviteRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `invites/${code}`);
  }

  if (!inviteSnap.exists()) {
    throw new Error('That invite code was not found. Please double-check the letters and numbers.');
  }

  const data = inviteSnap.data();
  if (data.status === 'used') {
    throw new Error('That invite code has already been used. Ask the patient for a new code.');
  }
  if (data.status === 'revoked') {
    throw new Error('That invite code was cancelled by the patient. Ask them to create a new code.');
  }
  const expiresAtMs = data.expiresAt instanceof Timestamp ? data.expiresAt.toMillis() : 0;
  if (expiresAtMs <= Date.now()) {
    throw new Error('That invite code has expired. Ask the patient to generate a fresh code.');
  }

  const patientId = String(data.patientId || '');
  const patientName = String(data.patientName || 'Patient').slice(0, 120);
  if (patientId === caregiver.uid) {
    throw new Error('You cannot redeem your own invite code.');
  }

  try {
    const batch = writeBatch(db);
    batch.update(inviteRef, {
      status: 'used',
      usedBy: caregiver.uid,
      usedByName: caregiver.displayName.slice(0, 120),
      usedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'patients', patientId, 'caregivers', caregiver.uid), {
      patientId,
      caregiverId: caregiver.uid,
      caregiverName: caregiver.displayName.slice(0, 120),
      inviteCode: code,
      status: 'active',
      linkedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'caregiverLinks', `${caregiver.uid}_${patientId}`), {
      caregiverId: caregiver.uid,
      patientId,
      patientName,
      caregiverName: caregiver.displayName.slice(0, 120),
      status: 'active',
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      caregiverId: caregiver.uid,
      patientId,
      patientName,
      caregiverName: caregiver.displayName,
      status: 'active',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invites/${code}`);
  }
}

// ---- Privacy & Data Rights (DPDP / GDPR / CCPA / COPPA) ----
export async function updateUserPrivacySettings(
  currentProfile: UserProfile,
  updates: {
    region?: PrivacyRegion;
    consentAccepted?: boolean;
    analyticsConsent?: boolean;
  }
): Promise<UserProfile> {
  const uid = currentProfile.uid;
  const path = `users/${uid}`;
  const isMinor = Boolean(currentProfile.isMinor);
  const nextConsentAccepted =
    typeof updates.consentAccepted === 'boolean'
      ? updates.consentAccepted
      : currentProfile.consentAccepted !== false;

  // Enforce strict invariant: minors and withdrawn-consent accounts always disable tracking/analytics
  const nextAnalyticsConsent =
    isMinor || !nextConsentAccepted
      ? false
      : typeof updates.analyticsConsent === 'boolean'
        ? updates.analyticsConsent
        : Boolean(currentProfile.analyticsConsent);
  const nextTrackingDisabled = isMinor || !nextConsentAccepted || !nextAnalyticsConsent;
  const nextRegion = updates.region ?? currentProfile.region ?? 'IN';

  const patch: Record<string, unknown> = {
    region: nextRegion,
    consentAccepted: nextConsentAccepted,
    consentVersion: CONSENT_POLICY_VERSION,
    consentUpdatedAt: serverTimestamp(),
    trackingDisabled: nextTrackingDisabled,
    analyticsConsent: nextAnalyticsConsent,
    updatedAt: serverTimestamp(),
  };

  if (!nextConsentAccepted) {
    patch.consentWithdrawnAt = serverTimestamp();
  }

  try {
    await updateDoc(doc(db, 'users', uid), patch);
    return {
      ...currentProfile,
      region: nextRegion,
      consentAccepted: nextConsentAccepted,
      consentVersion: CONSENT_POLICY_VERSION,
      consentUpdatedAtMs: Date.now(),
      consentWithdrawnAtMs: !nextConsentAccepted
        ? Date.now()
        : currentProfile.consentWithdrawnAtMs,
      trackingDisabled: nextTrackingDisabled,
      analyticsConsent: nextAnalyticsConsent,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function serializeFirestoreValue(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeFirestoreValue(item));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

export async function exportUserDataBundle(
  userProfile: UserProfile
): Promise<Record<string, unknown>> {
  const uid = userProfile.uid;
  const userSnap = await getDoc(doc(db, 'users', uid));

  const grievancesSnap = await getDocs(
    query(collection(db, 'grievanceRequests'), where('userId', '==', uid), limit(50))
  ).catch(() => null);

  const exportPayload: Record<string, unknown> = {
    exportedAtIso: new Date().toISOString(),
    exportSchemaVersion: '1.0',
    complianceFrameworks: ['India DPDP Act', 'EU GDPR', 'US CCPA/COPPA'],
    accountProfile: userSnap.exists()
      ? serializeFirestoreValue(userSnap.data())
      : userProfile,
    grievanceRequests: grievancesSnap
      ? grievancesSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [],
  };

  if (userProfile.role === 'patient') {
    const [
      patientSnap,
      summariesSnap,
      notesSnap,
      contactsSnap,
      alertsSnap,
      askSnap,
      drillSnap,
      nurseRequestsSnap,
      remindersSnap,
      caregiversSnap,
      invitesSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'patients', uid)).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'summaries'), limit(50))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'notes'), limit(200))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'contacts'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'alerts'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'askBeforeLeaving'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'drillSessions'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'nurseRequests'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'reminders'), limit(50))).catch(() => null),
      getDocs(query(collection(db, 'patients', uid, 'caregivers'), limit(50))).catch(() => null),
      getDocs(query(collection(db, 'invites'), where('patientId', '==', uid), limit(50))).catch(
        () => null
      ),
    ]);

    exportPayload.patientWorkspace = patientSnap?.exists()
      ? serializeFirestoreValue(patientSnap.data())
      : null;
    exportPayload.dischargeSummaries = summariesSnap
      ? summariesSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.careLogNotes = notesSnap
      ? notesSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.contacts = contactsSnap
      ? contactsSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.inAppAlerts = alertsSnap
      ? alertsSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.askBeforeLeaving = askSnap
      ? askSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.drillSessions = drillSnap
      ? drillSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.homeNurseRequests = nurseRequestsSnap
      ? nurseRequestsSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.reminders = remindersSnap
      ? remindersSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.linkedCaregivers = caregiversSnap
      ? caregiversSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
    exportPayload.inviteCodes = invitesSnap
      ? invitesSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
  } else {
    const linksSnap = await getDocs(
      query(collection(db, 'caregiverLinks'), where('caregiverId', '==', uid), limit(50))
    ).catch(() => null);
    exportPayload.linkedPatients = linksSnap
      ? linksSnap.docs.map((d) => ({
          id: d.id,
          ...(serializeFirestoreValue(d.data()) as Record<string, unknown>),
        }))
      : [];
  }

  return exportPayload;
}

async function deleteDocRefsInBatches(refs: Array<ReturnType<typeof doc>>): Promise<void> {
  const BATCH_LIMIT = 400;
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const chunk = refs.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export async function deleteUserAccountCascade(
  userProfile: UserProfile,
  firebaseUser: User
): Promise<{ deletedDocsCount: number }> {
  const uid = userProfile.uid;
  const refsToDelete: Array<ReturnType<typeof doc>> = [];

  // 1. Delete user's grievance records
  const grievancesSnap = await getDocs(
    query(collection(db, 'grievanceRequests'), where('userId', '==', uid), limit(100))
  ).catch(() => null);
  if (grievancesSnap) {
    for (const d of grievancesSnap.docs) refsToDelete.push(d.ref);
  }

  // 2. Delete patient workspace + all subcollections + caregiver links + invites
  if (userProfile.role === 'patient') {
    const subcollections = [
      'summaries',
      'notes',
      'contacts',
      'alerts',
      'askBeforeLeaving',
      'drillSessions',
      'nurseRequests',
      'reminders',
    ] as const;

    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, 'patients', uid, sub)).catch(() => null);
      if (snap) {
        for (const d of snap.docs) refsToDelete.push(d.ref);
      }
    }

    const caregiversSnap = await getDocs(collection(db, 'patients', uid, 'caregivers')).catch(
      () => null
    );
    if (caregiversSnap) {
      for (const d of caregiversSnap.docs) {
        const caregiverId = String(d.data().caregiverId || d.id);
        refsToDelete.push(d.ref);
        const linkRef = doc(db, 'caregiverLinks', `${caregiverId}_${uid}`);
        const linkSnap = await getDoc(linkRef).catch(() => null);
        if (linkSnap?.exists()) {
          refsToDelete.push(linkRef);
        }
      }
    }

    const invitesSnap = await getDocs(
      query(collection(db, 'invites'), where('patientId', '==', uid))
    ).catch(() => null);
    if (invitesSnap) {
      for (const d of invitesSnap.docs) refsToDelete.push(d.ref);
    }

    // Delete parent patient document after subcollection refs are queued
    const patientDocSnap = await getDoc(doc(db, 'patients', uid)).catch(() => null);
    if (patientDocSnap?.exists()) {
      refsToDelete.push(doc(db, 'patients', uid));
    }
  } else {
    // Caregiver account: unlink from all linked patients cleanly
    const linksSnap = await getDocs(
      query(collection(db, 'caregiverLinks'), where('caregiverId', '==', uid))
    ).catch(() => null);
    if (linksSnap) {
      for (const d of linksSnap.docs) {
        const patientId = String(d.data().patientId || '');
        if (patientId) {
          refsToDelete.push(doc(db, 'patients', patientId, 'caregivers', uid));
        }
        refsToDelete.push(d.ref);
      }
    }
  }

  // 3. Delete user profile document last so role-based rules remain valid during subcollection cleanup
  refsToDelete.push(doc(db, 'users', uid));

  await deleteDocRefsInBatches(refsToDelete);

  // 4. Clear browser-local GharCare preferences
  try {
    for (const key of Object.values(STORAGE_KEYS)) {
      window.localStorage.removeItem(key);
    }
    window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
  } catch {
    // Ignore localStorage cleanup errors
  }

  // 5. Permanently delete Firebase Auth user (re-authenticate if required by Firebase)
  try {
    await deleteUser(firebaseUser);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(firebaseUser, googleProvider);
      await deleteUser(firebaseUser);
    } else {
      throw err;
    }
  }

  return { deletedDocsCount: refsToDelete.length };
}

export async function saveGrievanceToFirestore(
  userId: string,
  payload: {
    ticketId: string;
    fullName: string;
    email: string;
    region: PrivacyRegion;
    category: GrievanceCategory;
    details: string;
  }
): Promise<GrievanceRecord> {
  const cleanTicketId = safeId(payload.ticketId, 'grv');
  const path = `grievanceRequests/${cleanTicketId}`;
  try {
    await setDoc(doc(db, 'grievanceRequests', cleanTicketId), {
      ticketId: cleanTicketId,
      userId,
      fullName: payload.fullName.trim().slice(0, 120),
      email: payload.email.trim().toLowerCase().slice(0, 254),
      region: payload.region,
      category: payload.category,
      details: payload.details.trim().slice(0, 2000),
      status: 'submitted',
      createdAt: serverTimestamp(),
    });
    return {
      ticketId: cleanTicketId,
      userId,
      fullName: payload.fullName.trim().slice(0, 120),
      email: payload.email.trim().toLowerCase().slice(0, 254),
      region: payload.region,
      category: payload.category,
      details: payload.details.trim().slice(0, 2000),
      status: 'submitted',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserGrievances(userId: string): Promise<GrievanceRecord[]> {
  const path = 'grievanceRequests';
  try {
    const q = query(
      collection(db, 'grievanceRequests'),
      where('userId', '==', userId),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const createdAtMs =
          data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          ticketId: String(data.ticketId || d.id),
          userId: String(data.userId || userId),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          region:
            data.region === 'IN' ||
            data.region === 'EU' ||
            data.region === 'US' ||
            data.region === 'OTHER'
              ? data.region
              : 'IN',
          category: (data.category as GrievanceCategory) || 'security-grievance',
          details: String(data.details || ''),
          status:
            data.status === 'resolved' || data.status === 'in-review'
              ? data.status
              : 'submitted',
          createdAtMs,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
