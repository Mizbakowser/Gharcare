export type PageId =
  | 'home'
  | 'upload'
  | 'care-plan'
  | 'food-guide'
  | 'drill'
  | 'caregiver'
  | 'home-nurse'
  | 'reminders'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'refund-policy'
  | 'cookie-policy'
  | 'grievance'
  | 'privacy-controls';

export type TextScale = 'standard' | 'large' | 'xlarge';

export type UserRole = 'patient' | 'caregiver';

export type PrivacyRegion = 'IN' | 'EU' | 'US' | 'OTHER';

export type ParentalConsentStatus = 'not-required' | 'pending' | 'verified';

export type GrievanceCategory =
  | 'data-access'
  | 'data-correction'
  | 'data-erasure'
  | 'consent-withdrawal'
  | 'minor-protection'
  | 'security-grievance';

export interface GrievanceRecord {
  ticketId: string;
  userId: string;
  fullName: string;
  email: string;
  region: PrivacyRegion;
  category: GrievanceCategory;
  details: string;
  status: 'submitted' | 'in-review' | 'resolved';
  createdAtMs: number;
}

export type UploadSourceType = 'sample' | 'pasted-text' | 'pdf' | 'image';

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'as-needed';

export type MedicationStatus = 'new' | 'continued' | 'short-course';

export interface UserProfile {
  uid: string;
  role: UserRole;
  displayName: string;
  email: string;
  region?: PrivacyRegion;
  dateOfBirth?: string;
  isMinor?: boolean;
  parentalConsentStatus?: ParentalConsentStatus;
  parentName?: string;
  parentEmail?: string;
  consentAccepted?: boolean;
  consentVersion?: string;
  consentUpdatedAtMs?: number;
  consentWithdrawnAtMs?: number;
  trackingDisabled?: boolean;
  analyticsConsent?: boolean;
}

export interface InviteRecord {
  code: string;
  patientId: string;
  patientName: string;
  status: 'active' | 'used' | 'revoked';
  expiresAtMs: number;
  usedByName?: string;
}

export interface LinkedCaregiverRecord {
  patientId: string;
  caregiverId: string;
  caregiverName: string;
  inviteCode: string;
  status: 'active';
}

export interface CaregiverLinkRecord {
  caregiverId: string;
  patientId: string;
  patientName: string;
  caregiverName: string;
  status: 'active';
}

export interface Medication {
  id: string;
  name: string;
  dose: string;
  plainPurpose: string;
  howToTake: string;
  timingLabel: string;
  slots: TimeSlot[];
  duration: string;
  status: MedicationStatus;
  statusLabel: string;
  caution?: string;
  sourceLine?: string;
  supplyRemaining?: number;
  lowSupplyThreshold?: number;
  supplyUnit?: string;
  refillRequestedAtIso?: string;
}

export interface DailyTask {
  id: string;
  title: string;
  detail: string;
  slot: TimeSlot;
  category: 'medicine' | 'breathing' | 'hydration' | 'activity' | 'monitoring';
}

export interface FollowUpVisit {
  id: string;
  provider: string;
  specialty: string;
  when: string;
  location: string;
  whatToBring: string[];
  questionsToAsk: string[];
  sourceLine?: string;
}

export interface WarningSign {
  id: string;
  symptom: string;
  action: string;
  level: 'call-doctor' | 'emergency' | 'Ask your doctor';
  sourceLine?: string;
}

export type ExtractionConfidence = 'high' | 'medium' | 'needs-review';

export interface ExtractedMedicine {
  id: string;
  name: string;
  dose: string;
  timing: string;
  sourceLine: string;
  confidence?: ExtractionConfidence;
  reviewWarning?: string;
}

export interface ExtractedFollowUp {
  id: string;
  dateOrTimeframe: string;
  providerOrClinic: string;
  notes: string;
  sourceLine: string;
  confidence?: ExtractionConfidence;
  reviewWarning?: string;
}

export interface ExtractedRestriction {
  id: string;
  instruction: string;
  sourceLine: string;
  confidence?: ExtractionConfidence;
  reviewWarning?: string;
}

export interface ExtractedWarningSign {
  id: string;
  sign: string;
  level: 'call-doctor' | 'emergency' | 'Ask your doctor';
  action: string;
  sourceLine: string;
  confidence?: ExtractionConfidence;
  reviewWarning?: string;
}

export interface ExtractionDraft {
  medicines: ExtractedMedicine[];
  followUps: ExtractedFollowUp[];
  restrictions: ExtractedRestriction[];
  warningSigns: ExtractedWarningSign[];
}

export const ASK_DOCTOR_LABEL = 'Ask your doctor';

export interface GlossaryTerm {
  term: string;
  plainMeaning: string;
  exampleInNote?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  correctInstruction?: string;
  sourceLine?: string;
}

export type CareJournalEntryType = 'care-note' | 'shift-handover';

export type CareJournalShiftWindow = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export interface CaregiverNote {
  id: string;
  timestamp: string;
  createdAtMs?: number;
  author: string;
  authorId?: string;
  authorRole?: UserRole;
  entryType?: CareJournalEntryType;
  shiftWindow?: CareJournalShiftWindow;
  category: 'Shift Handover' | 'Medicine' | 'Symptoms' | 'Meals & Fluids' | 'Questions';
  text: string;
  handoverSummary?: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  notes?: string;
  createdBy?: string;
}

export interface CaregiverShiftItem {
  id: string;
  label: string;
  detail: string;
}

export interface CareAlert {
  id: string;
  patientId: string;
  reportedBy: string;
  reportedByName: string;
  reportedItem: string;
  sourceLine: string;
  details: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  createdAtMs: number;
}

export type AskBeforeLeavingCategory =
  | 'unanswered-action'
  | 'unclear-medicine'
  | 'missing-warning-action'
  | 'clarification-needed';

export interface AskBeforeLeavingItem {
  id: string;
  patientId: string;
  summaryId: string;
  category: AskBeforeLeavingCategory;
  question: string;
  sourceLine: string;
  status: 'unresolved' | 'clarified';
  createdBy: string;
  createdByName: string;
  clarifiedNote?: string;
  clarifiedBy?: string;
  clarifiedByName?: string;
  clarifiedAtMs?: number;
  createdAtMs: number;
}

export type DrillAnswerOutcome =
  | 'understood'
  | 'needs-practice'
  | 'needs-clarification';

export interface DrillSavedAnswer {
  situationId: string;
  kind: 'warning' | 'medicine' | 'gap';
  targetLabel: string;
  selectedIndex: number;
  outcome: DrillAnswerOutcome;
  sourceLine: string;
  sourceText: string;
}

export interface DrillSessionRecord {
  id: string;
  patientId: string;
  summaryId: string;
  userId: string;
  language: 'en' | 'te' | 'hi';
  currentIndex: number;
  finished: boolean;
  answers: DrillSavedAnswer[];
  updatedAtMs: number;
}

export type HomeNurseCareType =
  | 'wound-dressing'
  | 'injections'
  | 'elderly-care'
  | 'vital-checks';

export type HomeNurseLanguage = 'English' | 'Telugu' | 'Hindi';

export type HomeNurseRequestStatus =
  | 'Requested'
  | 'Accepted'
  | 'Completed'
  | 'Cancelled';

export interface DemoNurseProfile {
  id: string;
  demoLabel: 'Demo profile';
  name: string;
  roleTitle: string;
  careTypes: HomeNurseCareType[];
  skills: string[];
  languages: HomeNurseLanguage[];
  availability: string;
  areasServed: string;
}

export interface HomeNurseRequestRecord {
  id: string;
  patientId: string;
  createdBy: string;
  createdByName: string;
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
  status: HomeNurseRequestStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ReminderActionStatus = 'taken' | 'snoozed' | 'skipped';

export type ReminderNotificationPhase = 'pre' | 'due' | 'snoozed';

export interface MedicineReminderItem {
  id: string;
  medicationId: string;
  medicineName: string;
  dose: string;
  timingLabel: string;
  sourceLine: string;
  isPrn: boolean;
  enabled: boolean;
  times: string[]; // Exact 24h times in HH:MM format
  preReminderMinutes: number; // Default 10, editable 1..120
}

export interface FollowUpReminderItem {
  id: string;
  followUpId: string;
  provider: string;
  location: string;
  whenText: string;
  sourceLine: string;
  enabled: boolean;
  date: string; // YYYY-MM-DD or '' until user sets exact date
  time: string; // Exact 24h time in HH:MM format
  preReminderMinutes: number; // Default 10, editable 1..120
}

export interface ReminderLogEntry {
  occurrenceKey: string;
  itemId: string;
  itemType: 'medicine' | 'followup' | 'test';
  title: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:MM
  phase: ReminderNotificationPhase;
  status: ReminderActionStatus;
  actedAtIso: string;
  snoozeUntilIso?: string;
}

export interface ReminderScheduleRecord {
  id: string;
  patientId: string;
  summaryId: string;
  updatedBy: string;
  defaultPreReminderMinutes: number;
  soundEnabled: boolean;
  medicineReminders: MedicineReminderItem[];
  followUpReminders: FollowUpReminderItem[];
  dailyLogs: ReminderLogEntry[];
  updatedAtMs: number;
}

export interface ActiveReminderAlert {
  alertKey: string;
  occurrenceKey: string;
  itemId: string;
  itemType: 'medicine' | 'followup' | 'test';
  phase: ReminderNotificationPhase;
  title: string;
  subtitle: string;
  sourceLine: string;
  scheduledDate: string;
  scheduledTime: string;
  preReminderMinutes: number;
  triggeredAtMs: number;
}

export interface DischargeSummary {
  id: string;
  isSample: boolean;
  sampleNotice?: string;
  sourceType?: UploadSourceType;
  fileName?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  imagePreviewDataUrl?: string;
  patientName: string;
  ageOrNote: string;
  hospitalName: string;
  dischargeDate: string;
  reasonForStay: string;
  plainOverview: string;
  rawText: string;
  medications: Medication[];
  dailyTasks: DailyTask[];
  followUps: FollowUpVisit[];
  warningSigns: WarningSign[];
  glossary: GlossaryTerm[];
  quizQuestions: QuizQuestion[];
  dietAndActivity: string[];
  restrictions?: ExtractedRestriction[];
  contacts: EmergencyContact[];
  shiftChecklist: CaregiverShiftItem[];
  createdAtMs?: number;
  updatedAtMs?: number;
}

export const MANDATORY_DISCLAIMER =
  "This app explains a doctor's instructions. It does not diagnose or change treatment.";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const APP_IMAGES = {
  hero: '/src/assets/images/home_care_hero_1798178747723.jpg',
  caregiver: '/src/assets/images/family_caregiver_guide_1798178748910.jpg',
  routine: '/src/assets/images/medicine_routine_flatlay_1798178748096.jpg',
} as const;
