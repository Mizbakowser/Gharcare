import { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Loader2,
  Pill,
  Plus,
  SkipForward,
  Stethoscope,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ActiveReminderAlert,
  DischargeSummary,
  EmergencyContact,
  FollowUpReminderItem,
  MedicineReminderItem,
  PageId,
  ReminderActionStatus,
  ReminderScheduleRecord,
} from '../types/gharcare';
import {
  clampPreReminderMinutes,
  CLOSED_APP_REMINDER_NOTICE,
  formatTime12h,
  isConfirmedFollowUp,
  isConfirmedMedicine,
  makeOccurrenceKey,
  playReminderChime,
  toLocalDateIso,
  unlockReminderAudio,
  type BrowserNotifPermission,
} from '../utils/reminders';
import {
  buildCalendarExportDraft,
  CALENDAR_REDOWNLOAD_NOTICE,
  generateRemindersIcs,
  getMedicinesMissingEndDate,
  triggerIcsDownload,
  type CalendarExportDraft,
  type GeneratedIcsResult,
} from '../utils/calendarIcs';
import { CalendarExportModal } from '../components/CalendarExportModal';
import {
  MedicationRefillTracker,
  type MedicationSupplyPatch,
} from '../components/MedicationRefillTracker';

interface RemindersPageProps {
  summary: DischargeSummary;
  hasConfirmedSummary: boolean;
  schedule: ReminderScheduleRecord | null;
  saving: boolean;
  notifPermission: BrowserNotifPermission;
  testReminderCountdownSec: number | null;
  onRequestNotifPermission: () => Promise<void>;
  pushSupported?: boolean;
  pushEnabled?: boolean;
  pushBusy?: boolean;
  pushError?: string | null;
  onEnablePush?: () => Promise<void>;
  onDisablePush?: () => Promise<void>;
  onSendInstantPopTest?: () => Promise<void>;
  onSaveSchedule: (next: ReminderScheduleRecord) => Promise<void>;
  onStartTestReminder: () => void;
  onCancelTestReminder: () => void;
  onQuickAction: (alert: ActiveReminderAlert, status: ReminderActionStatus) => void;
  onNavigate: (page: PageId) => void;
  doctorQuestions: string[];
  onAddDoctorQuestion: (question: string) => Promise<void> | void;
  onRemoveDoctorQuestion: (index: number) => Promise<void> | void;
  contacts: EmergencyContact[];
  onAddContact?: (entry: Omit<EmergencyContact, 'id' | 'createdBy'>) => Promise<void> | void;
  onUpdateMedicationSupply: (
    medicationId: string,
    patch: MedicationSupplyPatch
  ) => Promise<void> | void;
  onPostRefillToChat?: (message: string) => Promise<void> | void;
}

const PRE_REMINDER_PRESETS = [5, 10, 15, 30];
const MAX_DOCTOR_QUESTIONS = 30;
const MAX_DOCTOR_QUESTION_LENGTH = 240;
const SUGGESTED_DOCTOR_QUESTIONS = [
  'What side effects from my medicines should I watch for?',
  'Can my morning medicines be taken together after breakfast?',
  'When can I safely return to normal daily activities?',
];

export function RemindersPage({
  summary,
  hasConfirmedSummary,
  schedule,
  saving,
  notifPermission,
  testReminderCountdownSec,
  onRequestNotifPermission,
  pushSupported = false,
  pushEnabled = false,
  pushBusy = false,
  pushError = null,
  onEnablePush,
  onDisablePush,
  onSendInstantPopTest,
  onSaveSchedule,
  onStartTestReminder,
  onCancelTestReminder,
  onQuickAction,
  onNavigate,
  doctorQuestions,
  onAddDoctorQuestion,
  onRemoveDoctorQuestion,
  contacts,
  onAddContact,
  onUpdateMedicationSupply,
  onPostRefillToChat,
}: RemindersPageProps) {
  const [draft, setDraft] = useState<ReminderScheduleRecord | null>(schedule);
  const [dirty, setDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarDraft, setCalendarDraft] = useState<CalendarExportDraft | null>(null);
  const [calendarMissingPrompt, setCalendarMissingPrompt] = useState(false);
  const [calendarNotice, setCalendarNotice] = useState<string | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [questionInput, setQuestionInput] = useState('');
  const [questionFeedback, setQuestionFeedback] = useState<string | null>(null);
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [removingQuestionIdx, setRemovingQuestionIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!dirty) {
      setDraft(schedule);
    }
  }, [schedule, dirty]);

  const unconfirmedMedicines = useMemo(
    () => summary.medications.filter((m) => !isConfirmedMedicine(m)),
    [summary.medications]
  );

  const unconfirmedFollowUps = useMemo(
    () => summary.followUps.filter((f) => !isConfirmedFollowUp(f)),
    [summary.followUps]
  );

  const todayIso = toLocalDateIso(new Date());

  const todayStatusByOccurrence = useMemo(() => {
    const map = new Map<string, ReminderActionStatus>();
    for (const log of (draft?.dailyLogs ?? []).slice().reverse()) {
      if (log.scheduledDate === todayIso) {
        map.set(log.occurrenceKey, log.status);
      }
    }
    return map;
  }, [draft?.dailyLogs, todayIso]);

  const updateDraft = (updater: (prev: ReminderScheduleRecord) => ReminderScheduleRecord) => {
    setSaveMessage(null);
    setSaveError(null);
    setDraft((prev) => {
      if (!prev) return prev;
      return updater(prev);
    });
    setDirty(true);
  };

  const handleApplyDefaultPreToAll = () => {
    if (!draft) return;
    const pre = clampPreReminderMinutes(draft.defaultPreReminderMinutes);
    updateDraft((prev) => ({
      ...prev,
      defaultPreReminderMinutes: pre,
      medicineReminders: prev.medicineReminders.map((m) => ({
        ...m,
        preReminderMinutes: pre,
      })),
      followUpReminders: prev.followUpReminders.map((f) => ({
        ...f,
        preReminderMinutes: pre,
      })),
    }));
  };

  const updateMedicine = (
    id: string,
    updater: (item: MedicineReminderItem) => MedicineReminderItem
  ) => {
    updateDraft((prev) => ({
      ...prev,
      medicineReminders: prev.medicineReminders.map((m) =>
        m.id === id ? updater(m) : m
      ),
    }));
  };

  const updateFollowUp = (
    id: string,
    updater: (item: FollowUpReminderItem) => FollowUpReminderItem
  ) => {
    updateDraft((prev) => ({
      ...prev,
      followUpReminders: prev.followUpReminders.map((f) =>
        f.id === id ? updater(f) : f
      ),
    }));
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaveError(null);
    setSaveMessage(null);
    try {
      await onSaveSchedule(draft);
      setDirty(false);
      setSaveMessage('Reminder schedule saved.');
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Could not save reminder settings right now. Please try again.'
      );
    }
  };

  const handleToggleSound = async () => {
    if (!draft) return;
    unlockReminderAudio();
    const nextSound = !draft.soundEnabled;
    if (nextSound) {
      playReminderChime('pre');
    }
    const updated: ReminderScheduleRecord = {
      ...draft,
      soundEnabled: nextSound,
    };
    setDraft(updated);
    try {
      await onSaveSchedule(updated);
      setDirty(false);
    } catch {
      setDirty(true);
    }
  };

  const handleCalendarDownloaded = (result: GeneratedIcsResult) => {
    const parts: string[] = [];
    if (result.medicineSeriesCount > 0) {
      parts.push(
        `${result.medicineSeriesCount} medicine ${result.medicineSeriesCount === 1 ? 'reminder' : 'reminders'}`
      );
    }
    if (result.followUpEventCount > 0) {
      parts.push(
        `${result.followUpEventCount} follow-up ${result.followUpEventCount === 1 ? 'visit' : 'visits'}`
      );
    }
    setCalendarError(null);
    setCalendarNotice(
      `Downloaded ${result.fileName} (${parts.join(' and ')} · India Standard Time, with 10-minute and exact-time alarms). ${CALENDAR_REDOWNLOAD_NOTICE}`
    );
  };

  const handleAddToCalendarClick = (forceOpenModal = false) => {
    if (!draft) return;
    setCalendarError(null);
    setCalendarNotice(null);

    const exportDraft = buildCalendarExportDraft(summary, draft);
    if (exportDraft.medicines.length === 0 && exportDraft.followUps.length === 0) {
      setCalendarError(
        'Turn on at least one confirmed medicine reminder or choose a date for a confirmed follow-up before downloading.'
      );
      return;
    }

    const missingEndDates = getMedicinesMissingEndDate(exportDraft);
    if (forceOpenModal || missingEndDates.length > 0) {
      setCalendarDraft(exportDraft);
      setCalendarMissingPrompt(missingEndDates.length > 0);
      setCalendarModalOpen(true);
      return;
    }

    const result = generateRemindersIcs(summary, exportDraft);
    triggerIcsDownload(result);
    handleCalendarDownloaded(result);
  };

  const atQuestionLimit = doctorQuestions.length >= MAX_DOCTOR_QUESTIONS;

  const submitDoctorQuestion = async (rawText: string) => {
    const cleaned = rawText.trim().slice(0, MAX_DOCTOR_QUESTION_LENGTH);
    if (!cleaned) {
      setQuestionFeedback('Please enter a question or note to ask your doctor.');
      return;
    }
    if (atQuestionLimit) {
      setQuestionFeedback('You can keep up to 30 questions. Delete one to add another.');
      return;
    }
    if (doctorQuestions.some((q) => q.trim().toLowerCase() === cleaned.toLowerCase())) {
      setQuestionFeedback('This question is already on your consultation list.');
      return;
    }
    setQuestionFeedback(null);
    setAddingQuestion(true);
    try {
      await onAddDoctorQuestion(cleaned);
      setQuestionInput('');
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleRemoveQuestionClick = async (idx: number) => {
    setQuestionFeedback(null);
    setRemovingQuestionIdx(idx);
    try {
      await onRemoveDoctorQuestion(idx);
    } finally {
      setRemovingQuestionIdx(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Closed-Tab Pop Alert Status Notice */}
      {pushEnabled ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[#BFE3D0] bg-[#E6F5F3] p-4"
        >
          <BellRing
            className="mt-0.5 h-5 w-5 shrink-0 text-[#0D6E6E]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="text-sm text-[#0F2537]">
            <p className="font-semibold text-[#0D6E6E]">
              Closed-tab pop notifications are active on this device
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#344B5E]">
              Confirmed medicine reminders and family chat messages will arrive with a pop notification sound even when this browser tab is closed. Make sure your device is not on silent or Do Not Disturb.
            </p>
          </div>
        </div>
      ) : (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-[#F3D8A8] bg-[#FEF8EC] p-4"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="text-sm text-[#78350F]">
            <p className="font-semibold text-[#78350F]">
              Turn on Closed-Tab Pop Alerts below for reminders when GharCare is closed
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#92400E]">
              {CLOSED_APP_REMINDER_NOTICE}
            </p>
          </div>
        </div>
      )}

      {/* Page Header */}
      <header className="border-b border-[#DCEAE6] pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#5B7083]">
            Confirmed Instructions Only · {summary.patientName}
          </p>
          <h1 className="mt-1.5 font-display text-balance text-[clamp(1.6rem,4vw,2.15rem)] font-semibold leading-tight tracking-tight text-[#0F2537]">
            Medicine &amp; Follow-Up Reminders
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#344B5E]">
            Set exact times for each confirmed medicine and follow-up visit, and keep a consultation checklist of questions to ask your doctor.
          </p>
        </div>
      </header>

      {/* Consultation Questions Checklist */}
      <section
        aria-labelledby="doctor-questions-heading"
        className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
              <h2
                id="doctor-questions-heading"
                className="font-display text-base font-semibold text-[#0F2537]"
              >
                Things to Ask Your Doctor
              </h2>
            </div>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#5B7083]">
              Write down symptoms, medication doubts, or recovery questions so nothing gets forgotten during your next consultation.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#5B7083] shrink-0 sm:pt-0.5">
            {doctorQuestions.length} / {MAX_DOCTOR_QUESTIONS}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitDoctorQuestion(questionInput);
          }}
          className="space-y-2"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <label htmlFor="doctor-consultation-question" className="sr-only">
              Add a question to ask your doctor
            </label>
            <input
              id="doctor-consultation-question"
              type="text"
              maxLength={MAX_DOCTOR_QUESTION_LENGTH}
              disabled={atQuestionLimit || addingQuestion}
              value={questionInput}
              onChange={(e) => {
                setQuestionInput(e.target.value);
                if (questionFeedback) setQuestionFeedback(null);
              }}
              placeholder={
                atQuestionLimit
                  ? 'List limit reached (30 questions)'
                  : 'e.g., Should I continue this medicine after my follow-up?'
              }
              className="min-h-[44px] flex-1 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-sm text-[#0F2537] placeholder:text-[#94A3B8] transition-colors focus:border-[#0D6E6E] focus:outline-none focus:ring-2 focus:ring-[#0D6E6E]/15 disabled:bg-[#F8FAFC] disabled:text-[#5B7083]"
            />
            <button
              type="submit"
              disabled={atQuestionLimit || addingQuestion || !questionInput.trim()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0D6E6E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#095555] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {addingQuestion ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              Add question
            </button>
          </div>

          {(questionFeedback || questionInput.length >= 180) && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {questionFeedback ? (
                <p role="alert" className="font-medium text-[#B8352B]">
                  {questionFeedback}
                </p>
              ) : (
                <span />
              )}
              {questionInput.length >= 180 && (
                <span className="font-mono tabular-nums text-[#5B7083]">
                  {questionInput.length} / {MAX_DOCTOR_QUESTION_LENGTH}
                </span>
              )}
            </div>
          )}
        </form>

        {doctorQuestions.length === 0 ? (
          <div className="border-t border-[#EBF5F2] pt-4 space-y-3">
            <p className="text-sm text-[#5B7083]">
              Your consultation list is empty. Type a question above or add a common prompt:
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_DOCTOR_QUESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={addingQuestion}
                  onClick={() => void submitDoctorQuestion(suggestion)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#DCEAE6] bg-[#F8FAFC] px-3 py-1.5 text-left text-xs font-medium text-[#344B5E] transition-colors hover:border-[#0D6E6E] hover:bg-[#E6F5F3] hover:text-[#0D6E6E] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[#EBF5F2] border-t border-[#EBF5F2]">
            {doctorQuestions.map((question, idx) => (
              <li
                key={`${idx}-${question.slice(0, 24)}`}
                className="flex items-start justify-between gap-3 py-3 first:pt-3.5 last:pb-0"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#5B7083] pt-0.5 shrink-0">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <p className="text-sm leading-relaxed text-[#0F2537] break-words">
                    {question}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={removingQuestionIdx === idx}
                  onClick={() => void handleRemoveQuestionClick(idx)}
                  aria-label={`Delete question: ${question}`}
                  className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#5B7083] transition-colors hover:bg-[#FFF2F0] hover:text-[#D14338] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  {removingQuestionIdx === idx ? (
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Low-Supply Medication Refill Tracker */}
      <MedicationRefillTracker
        headingId="reminders-refill-tracker-heading"
        patientName={summary.patientName}
        medications={summary.medications}
        contacts={contacts}
        onUpdateSupply={onUpdateMedicationSupply}
        onAddContact={onAddContact}
        onPostRefillToChat={onPostRefillToChat}
      />

      {/* Confirmed Summary Gate */}
      {!hasConfirmedSummary || !draft ? (
        <section className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-[#5B7083]" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[#0F2537]">
                Confirm a discharge summary first
              </h2>
              <p className="text-sm leading-relaxed text-[#344B5E]">
                GharCare creates medicine and follow-up reminders strictly from confirmed discharge instructions so no unverified doses are ever scheduled. Upload and confirm your discharge paper (or load the sample care plan) to set up reminders.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0D6E6E] px-4 text-sm font-semibold text-white hover:bg-[#095555] cursor-pointer"
            >
              Upload &amp; Confirm Summary
            </button>
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F2537] hover:border-[#0F2537] cursor-pointer"
            >
              Open Care Plan
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Notification Controls, Pre-Reminder Default & 1-Minute Test */}
          <section className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Closed-Tab Pop Push Alerts + Sound */}
              <div className="rounded-lg border border-[#DCEAE6] bg-[#FAFBFA] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F2537]">
                    <BellRing className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
                    Closed-Tab Pop Alerts
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                      pushEnabled
                        ? 'border-[#BFE3D0] bg-[#ECFDF5] text-[#0D6E6E]'
                        : notifPermission === 'denied'
                          ? 'border-[#F9C9C4] bg-[#FFF2F0] text-[#D14338]'
                          : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#344B5E]'
                    }`}
                  >
                    {pushEnabled
                      ? 'Active (closed tab)'
                      : notifPermission === 'denied'
                        ? 'Blocked in browser'
                        : !pushSupported
                          ? 'In-tab only'
                          : 'Off'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#344B5E]">
                  {pushEnabled
                    ? 'Background push is enabled. You will receive a pop notification alert even when GharCare is closed, plus a crisp pop chime while open.'
                    : notifPermission === 'denied'
                      ? 'Notifications are blocked in your browser site settings. Allow notifications for this site to receive closed-tab pop alerts.'
                      : 'Enable background push so medicine reminders and family chat messages trigger a pop sound notification even when the tab is closed.'}
                </p>
                {pushError && (
                  <p role="alert" className="text-xs font-semibold text-[#D14338]">
                    {pushError}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {pushSupported && onEnablePush && onDisablePush ? (
                    pushEnabled ? (
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={() => void onDisablePush()}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F2537] hover:border-[#D14338] hover:text-[#D14338] disabled:opacity-60 cursor-pointer"
                      >
                        {pushBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Turn off closed-tab push
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={() => void onEnablePush()}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0D6E6E] px-3.5 text-xs font-semibold text-white hover:bg-[#095555] disabled:opacity-60 cursor-pointer"
                      >
                        {pushBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Enable Closed-Tab Pop Alerts
                      </button>
                    )
                  ) : notifPermission === 'default' ? (
                    <button
                      type="button"
                      onClick={() => void onRequestNotifPermission()}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0D6E6E] px-3.5 text-xs font-semibold text-white hover:bg-[#095555] cursor-pointer"
                    >
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      Allow Browser Notifications
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void handleToggleSound()}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F2537] hover:border-[#0F2537] cursor-pointer"
                  >
                    {draft.soundEnabled ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                        Pop sound: On
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-[#5B7083]" aria-hidden="true" />
                        Pop sound: Off
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unlockReminderAudio();
                      playReminderChime('due');
                      if (pushEnabled && onSendInstantPopTest) {
                        void onSendInstantPopTest();
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#344B5E] hover:text-[#0F2537] cursor-pointer"
                  >
                    Test pop sound
                  </button>
                </div>
              </div>

              {/* Pre-Reminder Timing + Test Reminder in 1 Minute */}
              <div className="rounded-lg border border-[#DCEAE6] bg-[#FAFBFA] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="default-pre-reminder-min"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F2537]"
                  >
                    <Clock className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
                    Pre-reminder before exact time
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="default-pre-reminder-min"
                    type="number"
                    min={1}
                    max={120}
                    value={draft.defaultPreReminderMinutes}
                    onChange={(e) => {
                      const val = clampPreReminderMinutes(Number(e.target.value));
                      updateDraft((prev) => ({
                        ...prev,
                        defaultPreReminderMinutes: val,
                      }));
                    }}
                    className="min-h-[40px] w-20 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-2.5 text-sm font-semibold text-[#0F2537]"
                  />
                  <span className="text-xs font-medium text-[#344B5E]">minutes before</span>
                  <div className="flex items-center gap-1">
                    {PRE_REMINDER_PRESETS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            defaultPreReminderMinutes: mins,
                          }))
                        }
                        className={`min-h-[34px] rounded-md px-2 text-xs font-semibold cursor-pointer ${
                          draft.defaultPreReminderMinutes === mins
                            ? 'bg-[#0F2537] text-white'
                            : 'border border-[#C2D9D3] bg-[#FFFFFF] text-[#344B5E] hover:text-[#0F2537]'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyDefaultPreToAll}
                    className="min-h-[34px] rounded-md border border-[#B7E1DC] bg-[#E6F5F3] px-2.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] cursor-pointer"
                  >
                    Apply to all
                  </button>
                </div>

                <div className="border-t border-[#DCEAE6] pt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onStartTestReminder}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0F2537] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D6E6E] cursor-pointer"
                  >
                    <AlarmClock className="h-3.5 w-3.5" aria-hidden="true" />
                    Test reminder in 1 minute
                  </button>

                  {testReminderCountdownSec !== null && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0D6E6E]">
                      <span>
                        Exact-time test in {testReminderCountdownSec}s
                        {testReminderCountdownSec > 15
                          ? ` (pre-reminder in ${testReminderCountdownSec - 15}s)`
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={onCancelTestReminder}
                        className="underline text-[#D14338] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Save Bar */}
            <div className="flex flex-col gap-2 border-t border-[#DCEAE6] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs">
                {saveError && (
                  <span role="alert" className="font-semibold text-[#D14338]">
                    {saveError}
                  </span>
                )}
                {!saveError && saveMessage && (
                  <span role="status" className="font-semibold text-[#0D6E6E]">
                    {saveMessage}
                  </span>
                )}
                {!saveError && !saveMessage && (
                  <span className="text-[#5B7083]">
                    {dirty
                      ? 'You have unsaved reminder time changes.'
                      : 'All reminder times are synced to your workspace.'}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={saving || !dirty}
                onClick={() => void handleSave()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0D6E6E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#095555] disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  'Save Reminder Times'
                )}
              </button>
            </div>

            {/* Calendar (.ics) Export Strip */}
            <div className="rounded-xl border border-[#B7E1DC] bg-[#F4FAF8] p-4 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-[#0F2537]">
                    Phone &amp; computer calendar alerts (works even when GharCare is closed)
                  </p>
                  <p className="text-xs leading-relaxed text-[#344B5E]">
                    Downloads an <span className="font-mono font-semibold">.ics</span> file in India Standard Time (IST · Asia/Kolkata) with start and end dates and two alarms: 10 minutes before and at the exact time. {CALENDAR_REDOWNLOAD_NOTICE}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAddToCalendarClick(false)}
                    className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0D6E6E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#095555] whitespace-nowrap cursor-pointer"
                  >
                    <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Add reminders to my calendar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddToCalendarClick(true)}
                    className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F2537] transition-colors hover:border-[#0F2537] whitespace-nowrap cursor-pointer"
                  >
                    Review dates
                  </button>
                </div>
              </div>

              {calendarError && (
                <p role="alert" className="text-xs font-semibold text-[#B8352B]">
                  {calendarError}
                </p>
              )}
              {calendarNotice && (
                <p
                  role="status"
                  className="rounded-lg border border-[#B7E1DC] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#0D6E6E]"
                >
                  {calendarNotice}
                </p>
              )}
            </div>
          </section>

          {/* 1. Confirmed Medicine Reminders */}
          <section className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Pill className="h-5 w-5 text-[#0D6E6E]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#0F2537]">
                  Confirmed Medicine Reminders ({draft.medicineReminders.length})
                </h2>
              </div>
              <p className="text-xs text-[#5B7083]">
                Set exact daily times for each confirmed medicine
              </p>
            </div>

            {draft.medicineReminders.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#C2D9D3] bg-[#FAFBFA] p-4 text-sm text-[#5B7083]">
                No confirmed scheduled medicines were found in this discharge summary.
              </p>
            ) : (
              <ul className="space-y-4">
                {draft.medicineReminders.map((med) => (
                  <li
                    key={med.id}
                    className="rounded-xl border border-[#DCEAE6] bg-[#FAFBFA] p-4 space-y-3"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-semibold text-[#0F2537]">
                            {med.medicineName}
                          </h3>
                          {med.dose && (
                            <span className="text-xs font-semibold text-[#0D6E6E]">
                              {med.dose}
                            </span>
                          )}
                          {med.isPrn && (
                            <span className="rounded border border-[#C2D9D3] bg-[#FFFFFF] px-2 py-0.5 text-xs font-medium text-[#344B5E]">
                              As needed (optional)
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#344B5E]">{med.timingLabel}</p>
                        {med.sourceLine && (
                          <p className="mt-0.5 text-xs text-[#5B7083]">
                            Confirmed line: &ldquo;{med.sourceLine}&rdquo;
                          </p>
                        )}
                      </div>

                      <label className="inline-flex min-h-[38px] shrink-0 items-center gap-2 text-xs font-semibold text-[#0F2537] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={med.enabled}
                          onChange={(e) =>
                            updateMedicine(med.id, (item) => ({
                              ...item,
                              enabled: e.target.checked,
                              times:
                                e.target.checked && item.times.length === 0
                                  ? ['08:00']
                                  : item.times,
                            }))
                          }
                          className="h-4 w-4 rounded border-[#C2D9D3] text-[#0D6E6E]"
                        />
                        {med.enabled ? 'Reminder on' : 'Reminder off'}
                      </label>
                    </div>

                    {/* Exact Times & Editable Pre-Reminder */}
                    <div className="flex flex-wrap items-center gap-2.5 border-t border-[#DCEAE6] pt-3">
                      {med.times.map((timeVal, idx) => {
                        const occKey = makeOccurrenceKey('medicine', med.id, todayIso, timeVal);
                        const todayStatus = todayStatusByOccurrence.get(occKey);
                        const quickAlert: ActiveReminderAlert = {
                          alertKey: `${occKey}__manual`,
                          occurrenceKey: occKey,
                          itemId: med.id,
                          itemType: 'medicine',
                          phase: 'due',
                          title: `${med.medicineName}${med.dose ? ` (${med.dose})` : ''}`,
                          subtitle: `Exact time (${formatTime12h(timeVal)}) · ${med.timingLabel}`,
                          sourceLine: med.sourceLine,
                          scheduledDate: todayIso,
                          scheduledTime: timeVal,
                          preReminderMinutes: med.preReminderMinutes,
                          triggeredAtMs: Date.now(),
                        };

                        return (
                          <div
                            key={`${med.id}-t-${idx}`}
                            className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-2.5 py-1.5"
                          >
                            <label
                              htmlFor={`med-time-${med.id}-${idx}`}
                              className="sr-only"
                            >
                              Exact time {idx + 1} for {med.medicineName}
                            </label>
                            <input
                              id={`med-time-${med.id}-${idx}`}
                              type="time"
                              value={timeVal}
                              onChange={(e) => {
                                const nextVal = e.target.value;
                                if (!nextVal) return;
                                updateMedicine(med.id, (item) => ({
                                  ...item,
                                  times: item.times.map((t, i) => (i === idx ? nextVal : t)),
                                }));
                              }}
                              className="min-h-[34px] text-sm font-semibold text-[#0F2537] focus:outline-none"
                            />
                            {med.times.length > 1 && (
                              <button
                                type="button"
                                aria-label={`Remove ${timeVal} time`}
                                onClick={() =>
                                  updateMedicine(med.id, (item) => ({
                                    ...item,
                                    times: item.times.filter((_, i) => i !== idx),
                                  }))
                                }
                                className="flex h-7 w-7 items-center justify-center rounded text-[#5B7083] hover:bg-[#FFF2F0] hover:text-[#D14338] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}

                            {/* Inline Taken / Snooze / Skipped controls for today */}
                            <div className="flex flex-wrap items-center gap-1 border-t sm:border-t-0 sm:border-l border-[#DCEAE6] pt-1.5 sm:pt-0 sm:pl-2">
                              {todayStatus ? (
                                <span
                                  className={`rounded px-2 py-0.5 text-xs font-semibold capitalize ${
                                    todayStatus === 'taken'
                                      ? 'bg-[#E6F5F3] text-[#0D6E6E]'
                                      : todayStatus === 'skipped'
                                        ? 'bg-[#F4FAF8] text-[#5B7083]'
                                        : 'bg-[#FEF8EC] text-[#B45309]'
                                  }`}
                                >
                                  {todayStatus}
                                </span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onQuickAction(quickAlert, 'taken')}
                                    title="Mark Taken"
                                    className="inline-flex min-h-[30px] items-center gap-1 rounded bg-[#E6F5F3] px-2 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] cursor-pointer"
                                  >
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                    Taken
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onQuickAction(quickAlert, 'snoozed')}
                                    title="Snooze 10 minutes"
                                    className="inline-flex min-h-[30px] items-center gap-1 rounded bg-[#E6F5F3] px-2 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] cursor-pointer"
                                  >
                                    <AlarmClock className="h-3 w-3" aria-hidden="true" />
                                    Snooze
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onQuickAction(quickAlert, 'skipped')}
                                    title="Mark Skipped"
                                    className="inline-flex min-h-[30px] items-center gap-1 rounded bg-[#F4FAF8] px-2 text-xs font-semibold text-[#344B5E] hover:text-[#0F2537] cursor-pointer"
                                  >
                                    <SkipForward className="h-3 w-3" aria-hidden="true" />
                                    Skipped
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {med.times.length < 8 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateMedicine(med.id, (item) => ({
                              ...item,
                              enabled: true,
                              times: [...item.times, item.times.length === 0 ? '08:00' : '20:00'],
                            }))
                          }
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-dashed border-[#94A3B8] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0D6E6E] hover:border-[#0D6E6E] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add time
                        </button>
                      )}
                    </div>

                    {/* Per-medicine editable pre-reminder lead time */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#344B5E]">
                      <label htmlFor={`med-pre-${med.id}`} className="font-medium">
                        Pre-reminder:
                      </label>
                      <input
                        id={`med-pre-${med.id}`}
                        type="number"
                        min={1}
                        max={120}
                        value={med.preReminderMinutes}
                        onChange={(e) =>
                          updateMedicine(med.id, (item) => ({
                            ...item,
                            preReminderMinutes: clampPreReminderMinutes(Number(e.target.value)),
                          }))
                        }
                        className="min-h-[32px] w-16 rounded border border-[#C2D9D3] bg-[#FFFFFF] px-2 text-xs font-semibold text-[#0F2537]"
                      />
                      <span>
                        min before each time (plus an alert at the exact time)
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {unconfirmedMedicines.length > 0 && (
              <p className="rounded-lg border border-[#DCEAE6] bg-[#FAFBFA] px-3.5 py-2.5 text-xs text-[#5B7083]">
                Excluded from reminders until confirmed with your doctor ({unconfirmedMedicines.length}):{' '}
                {unconfirmedMedicines.map((m) => m.name).join(', ')}.
              </p>
            )}
          </section>

          {/* 2. Confirmed Follow-Up Reminders */}
          <section className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-[#0D6E6E]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#0F2537]">
                  Confirmed Follow-Up Reminders ({draft.followUpReminders.length})
                </h2>
              </div>
              <p className="text-xs text-[#5B7083]">
                Set the exact appointment date and time for confirmed follow-ups
              </p>
            </div>

            {draft.followUpReminders.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#C2D9D3] bg-[#FAFBFA] p-4 text-sm text-[#5B7083]">
                No confirmed follow-up visits were listed in this discharge summary.
              </p>
            ) : (
              <ul className="space-y-4">
                {draft.followUpReminders.map((fu) => (
                  <li
                    key={fu.id}
                    className="rounded-xl border border-[#DCEAE6] bg-[#FAFBFA] p-4 space-y-3"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#0F2537]">
                          {fu.provider}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#344B5E]">
                          {fu.whenText}
                          {fu.location ? ` · ${fu.location}` : ''}
                        </p>
                        {fu.sourceLine && (
                          <p className="mt-0.5 text-xs text-[#5B7083]">
                            Confirmed line: &ldquo;{fu.sourceLine}&rdquo;
                          </p>
                        )}
                      </div>

                      <label className="inline-flex min-h-[38px] shrink-0 items-center gap-2 text-xs font-semibold text-[#0F2537] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={fu.enabled}
                          onChange={(e) =>
                            updateFollowUp(fu.id, (item) => ({
                              ...item,
                              enabled: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-[#C2D9D3] text-[#0D6E6E]"
                        />
                        {fu.enabled ? 'Reminder on' : 'Reminder off'}
                      </label>
                    </div>

                    <div className="grid gap-3 border-t border-[#DCEAE6] pt-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor={`fu-date-${fu.id}`}
                          className="block text-xs font-semibold text-[#344B5E]"
                        >
                          Appointment date
                        </label>
                        <input
                          id={`fu-date-${fu.id}`}
                          type="date"
                          value={fu.date}
                          onChange={(e) =>
                            updateFollowUp(fu.id, (item) => ({
                              ...item,
                              date: e.target.value,
                              enabled: Boolean(e.target.value) ? true : item.enabled,
                            }))
                          }
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm text-[#0F2537]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`fu-time-${fu.id}`}
                          className="block text-xs font-semibold text-[#344B5E]"
                        >
                          Exact time
                        </label>
                        <input
                          id={`fu-time-${fu.id}`}
                          type="time"
                          value={fu.time}
                          onChange={(e) =>
                            updateFollowUp(fu.id, (item) => ({
                              ...item,
                              time: e.target.value || '09:00',
                            }))
                          }
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm text-[#0F2537]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`fu-pre-${fu.id}`}
                          className="block text-xs font-semibold text-[#344B5E]"
                        >
                          Pre-reminder (min before)
                        </label>
                        <input
                          id={`fu-pre-${fu.id}`}
                          type="number"
                          min={1}
                          max={120}
                          value={fu.preReminderMinutes}
                          onChange={(e) =>
                            updateFollowUp(fu.id, (item) => ({
                              ...item,
                              preReminderMinutes: clampPreReminderMinutes(Number(e.target.value)),
                            }))
                          }
                          className="mt-1 min-h-[40px] w-full rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm text-[#0F2537]"
                        />
                      </div>
                    </div>

                    {fu.enabled && !fu.date && (
                      <p className="text-xs font-medium text-[#92400E]">
                        Choose an appointment date above so GharCare knows when to alert you.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {unconfirmedFollowUps.length > 0 && (
              <p className="rounded-lg border border-[#DCEAE6] bg-[#FAFBFA] px-3.5 py-2.5 text-xs text-[#5B7083]">
                Excluded from follow-up reminders until confirmed with your doctor ({unconfirmedFollowUps.length}).
              </p>
            )}
          </section>

          {/* 3. Recent Reminder Activity Log */}
          <section className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0F2537]">
              Recent reminder responses ({draft.dailyLogs.length})
            </h2>
            {draft.dailyLogs.length === 0 ? (
              <p className="text-xs text-[#5B7083]">
                Responses from Taken, Snooze, and Skipped buttons will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-[#EBF5F2] text-xs">
                {draft.dailyLogs.slice(0, 12).map((log, idx) => (
                  <li
                    key={`${log.occurrenceKey}-${log.actedAtIso}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <span className="font-semibold text-[#0F2537]">{log.title}</span>
                      <span className="ml-2 text-[#5B7083]">
                        {log.scheduledDate} · {formatTime12h(log.scheduledTime)}
                      </span>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold capitalize ${
                        log.status === 'taken'
                          ? 'bg-[#E6F5F3] text-[#0D6E6E]'
                          : log.status === 'skipped'
                            ? 'bg-[#F4FAF8] text-[#5B7083]'
                            : 'bg-[#FEF8EC] text-[#B45309]'
                      }`}
                    >
                      {log.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <CalendarExportModal
        open={calendarModalOpen}
        summary={summary}
        initialDraft={calendarDraft}
        promptedForMissingEndDates={calendarMissingPrompt}
        onClose={() => setCalendarModalOpen(false)}
        onDownloaded={handleCalendarDownloaded}
      />
    </div>
  );
}
