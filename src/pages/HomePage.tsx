import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  FileUp,
  Flag,
  FolderOpen,
  HeartHandshake,
  History,
  LayoutDashboard,
  Loader2,
  MessageSquareText,
  Moon,
  Package,
  Send,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  ASK_DOCTOR_LABEL,
  type ActiveReminderAlert,
  type AskBeforeLeavingItem,
  type CareAlert,
  type CaregiverLinkRecord,
  type CaregiverNote,
  type DischargeSummary,
  type EmergencyContact,
  type HomeNurseRequestRecord,
  type InviteRecord,
  type LinkedCaregiverRecord,
  type Medication,
  type PageId,
  type ReminderActionStatus,
  type ReminderScheduleRecord,
  type UserProfile,
} from '../types/gharcare';
import { SampleNotice } from '../components/SampleNotice';
import { SlidePillConfirm } from '../components/SlidePillConfirm';
import {
  AnimatedCheckmark,
  useJustCheckedKeys,
} from '../components/AnimatedCheckmark';
import { getEffectiveSupply } from '../components/MedicationRefillTracker';
import {
  CareHistoryPanel,
  CaregiverConnectionsCard,
  NotificationCentrePanel,
  PatientProfileCard,
  SummaryLibraryPanel,
  UpcomingFollowUpsCard,
} from '../components/PatientPortalSections';
import {
  Button,
  Card,
  DataTable,
  type WorkspaceAudience,
} from '../components/ui/DesignSystem';
import { buildMedicationTimeline, formatHourLabel } from '../utils/medicationTimeline';
import { buildDayByDayPlan } from '../utils/carePlanDays';
import { formatTime12h, toLocalDateIso } from '../utils/reminders';
import { APP_UI_COPY, type AppLanguage, type AppUiCopy } from '../utils/i18n';

type PatientPortalTab = 'overview' | 'library' | 'notifications' | 'history';

interface HomePageProps {
  summary: DischargeSummary;
  savedSummaries?: DischargeSummary[];
  hasConfirmedSummary?: boolean;
  workspaceView?: WorkspaceAudience;
  onChangeWorkspaceView?: (view: WorkspaceAudience) => void;
  language?: AppLanguage;
  userProfile: UserProfile | null;
  reminderSchedule: ReminderScheduleRecord | null;
  activeReminderAlerts?: ActiveReminderAlert[];
  checkedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  completedTaskCount: number;
  totalTaskCount?: number;
  unresolvedAskCount: number;
  askBeforeLeavingItems?: AskBeforeLeavingItem[];
  homeNurseRequests?: HomeNurseRequestRecord[];
  alerts?: CareAlert[];
  contacts?: EmergencyContact[];
  linkedCaregiverCount?: number;
  linkedCaregivers?: LinkedCaregiverRecord[];
  linkedPatients?: CaregiverLinkRecord[];
  activePatientId?: string | null;
  invites?: InviteRecord[];
  inviteBusy?: boolean;
  inviteError?: string | null;
  onCreateInvite?: () => Promise<void>;
  onSelectPatient?: (patientId: string) => void;
  onSelectSavedSummary?: (summaryId: string) => Promise<void>;
  onDeleteSavedSummary?: (summaryId: string) => Promise<void>;
  onUpdateDisplayName?: (nextName: string) => Promise<void>;
  onAcknowledgeAlert?: (alertId: string) => Promise<void>;
  onReminderAction?: (alert: ActiveReminderAlert, status: ReminderActionStatus) => Promise<void> | void;
  onOpenReportProblem?: () => void;
  onNavigate: (page: PageId) => void;
  onOpenAskBeforeLeaving: () => void;
  onOpenFamilyJournal?: () => void;
  onOpenChatDrawer?: () => void;
  notes?: CaregiverNote[];
  unreadChatCount?: number;
  canQuickPostNote?: boolean;
  onQuickAddNote?: (text: string) => Promise<void>;
  onLoadSample: () => Promise<void> | void;
}

interface NextMedicineCandidate {
  id: string;
  checklistKey?: string;
  medicineName: string;
  dose: string;
  howToTake: string;
  timeLabel: string;
  targetMs: number;
  isTomorrow: boolean;
  needsDoctorCheck: boolean;
}

interface TodayTimelineEntry {
  key: string;
  sortMinutes: number;
  timeLabel: string;
  title: string;
  detail: string;
  kind: 'medicine' | 'task' | 'as-needed';
  checked: boolean;
}

interface ClinicalMedRow {
  med: Medication;
  firstChecklistKey: string | null;
  checkedCount: number;
  totalDoses: number;
  supplyRemaining: number;
  supplyUnit: string;
  isLow: boolean;
  isOut: boolean;
}

const DEFAULT_TIMELINE_VISIBLE = 5;

function getGreetingPrefix(date: Date, copy: AppUiCopy['home']): string {
  const hour = date.getHours();
  if (hour < 12) return copy.goodMorning;
  if (hour < 17) return copy.goodAfternoon;
  return copy.goodEvening;
}

function parseHHMMToMinutes(hhmm: string): number | null {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function formatCountdown(
  diffMs: number,
  copy: AppUiCopy['home']
): { label: string; isDueNow: boolean } {
  if (diffMs <= 60_000) {
    return { label: copy.dueNow, isDueNow: true };
  }
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return { label: copy.inMinutes(minutes), isDueNow: false };
  }
  if (minutes === 0) {
    return { label: copy.inHours(hours), isDueNow: false };
  }
  return { label: copy.inHoursMinutes(hours, minutes), isDueNow: false };
}

function medNeedsDoctorCheck(name: string, dose: string, howToTake: string): boolean {
  const hay = `${name} ${dose} ${howToTake}`.toLowerCase();
  return hay.includes(ASK_DOCTOR_LABEL.toLowerCase());
}

export function HomePage({
  summary,
  savedSummaries = [],
  hasConfirmedSummary = false,
  workspaceView = 'patient-family',
  onChangeWorkspaceView,
  language = 'en',
  userProfile,
  reminderSchedule,
  activeReminderAlerts = [],
  checkedTasks,
  onToggleTask,
  completedTaskCount,
  totalTaskCount,
  unresolvedAskCount,
  askBeforeLeavingItems = [],
  homeNurseRequests = [],
  alerts = [],
  contacts = [],
  linkedCaregiverCount = 0,
  linkedCaregivers = [],
  linkedPatients = [],
  activePatientId = null,
  invites = [],
  inviteBusy = false,
  inviteError = null,
  onCreateInvite,
  onSelectPatient,
  onSelectSavedSummary,
  onDeleteSavedSummary,
  onUpdateDisplayName,
  onAcknowledgeAlert,
  onReminderAction,
  onOpenReportProblem,
  onNavigate,
  onOpenAskBeforeLeaving,
  onOpenFamilyJournal,
  onOpenChatDrawer,
  notes = [],
  unreadChatCount = 0,
  canQuickPostNote = false,
  onQuickAddNote,
  onLoadSample,
}: HomePageProps) {
  const copy = APP_UI_COPY[language].home;
  const [portalTab, setPortalTab] = useState<PatientPortalTab>('overview');
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'pending'>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showAllTimeline, setShowAllTimeline] = useState(false);
  const [quickChatText, setQuickChatText] = useState('');
  const [quickSending, setQuickSending] = useState(false);
  const [recentSlide, setRecentSlide] = useState<{
    key: string;
    medicineName: string;
  } | null>(null);
  const justCheckedKeys = useJustCheckedKeys(checkedTasks);

  const latestFamilyNote = useMemo(() => {
    if (notes.length === 0) return null;
    return [...notes].sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0))[0];
  }, [notes]);

  const handleQuickChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickChatText.trim();
    if (!trimmed || !onQuickAddNote || quickSending) return;
    setQuickSending(true);
    try {
      await onQuickAddNote(trimmed);
      setQuickChatText('');
    } finally {
      setQuickSending(false);
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!recentSlide) return;
    const timer = window.setTimeout(() => {
      setRecentSlide(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [recentSlide]);

  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const todayIso = toLocalDateIso(now);
  const totalTasks = totalTaskCount ?? summary.dailyTasks.length;

  const firstName = useMemo(() => {
    const raw = userProfile?.displayName?.trim() || '';
    if (!raw) return '';
    return raw.split(/\s+/)[0] || '';
  }, [userProfile]);

  const greetingHeading = firstName
    ? `${getGreetingPrefix(now, copy)}, ${firstName}`
    : getGreetingPrefix(now, copy);

  const timelineRows = useMemo(
    () => buildMedicationTimeline(summary.medications, 1, 8),
    [summary.medications]
  );

  // Next upcoming medicine with live countdown
  const nextMedicine = useMemo<NextMedicineCandidate | null>(() => {
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();
    const oneDayMs = 24 * 60 * 60 * 1000;

    const candidates: NextMedicineCandidate[] = [];

    if (reminderSchedule && reminderSchedule.medicineReminders.length > 0) {
      const takenTodayKeys = new Set(
        reminderSchedule.dailyLogs
          .filter((log) => log.scheduledDate === todayIso && log.status === 'taken')
          .map((log) => `${log.itemId}_${log.scheduledTime}`)
      );

      for (const rem of reminderSchedule.medicineReminders) {
        if (!rem.enabled || rem.times.length === 0) continue;
        const matchedMed = summary.medications.find((m) => m.id === rem.medicationId);
        const matchedRow = timelineRows.find((r) => r.medication.id === rem.medicationId);
        rem.times.forEach((timeStr, idx) => {
          const mins = parseHHMMToMinutes(timeStr);
          if (mins === null) return;
          const todayTargetMs = startOfTodayMs + mins * 60_000;
          const fallbackDose = matchedRow?.doses[idx] ?? matchedRow?.doses[0];
          const checklistKey = fallbackDose
            ? fallbackDose.checklistKey
            : `d1__${rem.medicationId}_t${idx}`;
          const takenToday =
            takenTodayKeys.has(`${rem.id}_${timeStr}`) || Boolean(checkedTasks[checklistKey]);
          const doseText = rem.dose || matchedMed?.dose || '';
          const howText = matchedMed?.howToTake || matchedMed?.timingLabel || '';
          const needsDoctorCheck = medNeedsDoctorCheck(rem.medicineName, doseText, howText);

          if (!takenToday && todayTargetMs >= nowMs - 10 * 60_000) {
            candidates.push({
              id: `${rem.id}_${timeStr}`,
              checklistKey,
              medicineName: rem.medicineName,
              dose: doseText,
              howToTake: howText,
              timeLabel: formatTime12h(timeStr),
              targetMs: todayTargetMs,
              isTomorrow: false,
              needsDoctorCheck,
            });
          } else {
            candidates.push({
              id: `${rem.id}_${timeStr}_tmrw`,
              checklistKey,
              medicineName: rem.medicineName,
              dose: doseText,
              howToTake: howText,
              timeLabel: formatTime12h(timeStr),
              targetMs: todayTargetMs + oneDayMs,
              isTomorrow: true,
              needsDoctorCheck,
            });
          }
        });
      }
    }

    if (candidates.length === 0) {
      for (const row of timelineRows) {
        if (!row.isActiveOnDay || row.isPrn || row.isUnclear || row.doses.length === 0) {
          continue;
        }
        for (const dose of row.doses) {
          const mins = Math.round(dose.hour * 60);
          const todayTargetMs = startOfTodayMs + mins * 60_000;
          const isChecked = Boolean(checkedTasks[dose.checklistKey]);
          const howText = row.medication.howToTake || row.medication.timingLabel;
          const needsDoctorCheck = medNeedsDoctorCheck(
            row.medication.name,
            row.medication.dose,
            howText
          );

          if (!isChecked && todayTargetMs >= nowMs - 15 * 60_000) {
            candidates.push({
              id: dose.id,
              checklistKey: dose.checklistKey,
              medicineName: row.medication.name,
              dose: row.medication.dose,
              howToTake: howText,
              timeLabel: formatHourLabel(dose.hour, false),
              targetMs: todayTargetMs,
              isTomorrow: false,
              needsDoctorCheck,
            });
          } else {
            candidates.push({
              id: `${dose.id}_tmrw`,
              checklistKey: dose.checklistKey,
              medicineName: row.medication.name,
              dose: row.medication.dose,
              howToTake: howText,
              timeLabel: formatHourLabel(dose.hour, false),
              targetMs: todayTargetMs + oneDayMs,
              isTomorrow: true,
              needsDoctorCheck,
            });
          }
        }
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.targetMs - b.targetMs);
    return candidates[0];
  }, [reminderSchedule, summary.medications, timelineRows, checkedTasks, now, nowMs, todayIso]);

  // Clean chronological list for Today's timeline
  const todayTimeline = useMemo<TodayTimelineEntry[]>(() => {
    const entries: TodayTimelineEntry[] = [];
    const seenKeys = new Set<string>();

    for (const row of timelineRows) {
      if (!row.isActiveOnDay) continue;
      if (row.isPrn) {
        const key = `d1__${row.medication.id}_as-needed`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          entries.push({
            key,
            sortMinutes: 24 * 60 + 10,
            timeLabel: copy.slotAsNeeded,
            title: row.medication.name,
            detail: row.medication.dose,
            kind: 'as-needed',
            checked: Boolean(checkedTasks[key]),
          });
        }
        continue;
      }

      if (row.isUnclear) continue;

      const customRem = reminderSchedule?.medicineReminders.find(
        (r) => r.medicationId === row.medication.id && r.enabled && r.times.length > 0
      );

      if (customRem) {
        customRem.times.forEach((timeStr, idx) => {
          const mins = parseHHMMToMinutes(timeStr) ?? 8 * 60;
          const fallbackDose = row.doses[idx] ?? row.doses[0];
          const key = fallbackDose
            ? fallbackDose.checklistKey
            : `d1__${row.medication.id}_t${idx}`;
          if (seenKeys.has(key)) return;
          seenKeys.add(key);
          entries.push({
            key,
            sortMinutes: mins,
            timeLabel: formatTime12h(timeStr),
            title: row.medication.name,
            detail: row.medication.dose,
            kind: 'medicine',
            checked: Boolean(checkedTasks[key]),
          });
        });
      } else {
        for (const dose of row.doses) {
          if (seenKeys.has(dose.checklistKey)) continue;
          seenKeys.add(dose.checklistKey);
          entries.push({
            key: dose.checklistKey,
            sortMinutes: Math.round(dose.hour * 60),
            timeLabel: formatHourLabel(dose.hour, false),
            title: row.medication.name,
            detail: row.medication.dose,
            kind: 'medicine',
            checked: Boolean(checkedTasks[dose.checklistKey]),
          });
        }
      }
    }

    const dayOne = buildDayByDayPlan(summary, 1)[0];
    if (dayOne) {
      for (const item of dayOne.items) {
        if (item.kind !== 'task') continue;
        if (seenKeys.has(item.key)) continue;
        seenKeys.add(item.key);
        const slotMinutes =
          item.slot === 'morning'
            ? 9 * 60
            : item.slot === 'afternoon'
            ? 14 * 60
            : item.slot === 'evening'
            ? 19 * 60
            : 24 * 60 + 20;
        const slotLabel =
          item.slot === 'morning'
            ? copy.slotMorning
            : item.slot === 'afternoon'
            ? copy.slotAfternoon
            : item.slot === 'evening'
            ? copy.slotEvening
            : copy.slotAnytime;
        entries.push({
          key: item.key,
          sortMinutes: slotMinutes,
          timeLabel: slotLabel,
          title: item.title,
          detail: item.detail,
          kind: 'task',
          checked: Boolean(checkedTasks[item.key]),
        });
      }
    }

    entries.sort((a, b) => a.sortMinutes - b.sortMinutes);
    return entries;
  }, [timelineRows, reminderSchedule, summary, checkedTasks, copy]);

  const clinicalMedRows = useMemo<ClinicalMedRow[]>(() => {
    return summary.medications.map((med) => {
      const supply = getEffectiveSupply(med);
      const row = timelineRows.find((r) => r.medication.id === med.id);
      const keys =
        row && row.doses.length > 0
          ? row.doses.map((d) => d.checklistKey)
          : row?.isPrn
          ? [`d1__${med.id}_as-needed`]
          : [];
      const checkedCount = keys.filter((k) => Boolean(checkedTasks[k])).length;
      const firstUnchecked = keys.find((k) => !checkedTasks[k]) ?? keys[0] ?? null;

      return {
        med,
        firstChecklistKey: firstUnchecked,
        checkedCount,
        totalDoses: keys.length,
        supplyRemaining: supply.remaining,
        supplyUnit: supply.unit,
        isLow: supply.isLow,
        isOut: supply.isOut,
      };
    });
  }, [summary.medications, timelineRows, checkedTasks]);

  const filteredTimeline = useMemo(
    () => (timelineFilter === 'pending' ? todayTimeline.filter((t) => !t.checked) : todayTimeline),
    [todayTimeline, timelineFilter]
  );
  const pendingTaskCount = useMemo(
    () => todayTimeline.filter((t) => !t.checked).length,
    [todayTimeline]
  );
  const visibleTimeline = showAllTimeline
    ? filteredTimeline
    : filteredTimeline.slice(0, DEFAULT_TIMELINE_VISIBLE);
  const hiddenCount = Math.max(0, filteredTimeline.length - DEFAULT_TIMELINE_VISIBLE);

  const countdown = nextMedicine
    ? formatCountdown(nextMedicine.targetMs - nowMs, copy)
    : null;

  const dateLocale = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  const formattedDate = now.toLocaleDateString(dateLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const doneToday = copy.doneToday(completedTaskCount, totalTasks);
  const adherencePct =
    totalTasks > 0 ? Math.min(100, Math.round((completedTaskCount / totalTasks) * 100)) : 0;
  const lowSupplyCount = clinicalMedRows.filter((r) => r.isLow).length;
  const openEscalations = alerts.filter((a) => !a.acknowledged);
  const notificationCount =
    activeReminderAlerts.length +
    openEscalations.length +
    lowSupplyCount +
    (unreadChatCount > 0 ? 1 : 0);

  // =========================================================================
  // HOSPITAL STAFF & ADMINISTRATORS EXPERIENCE (Real live case data)
  // =========================================================================
  if (workspaceView === 'hospital-staff') {
    const medHeaders: Array<{ label: string; align?: 'left' | 'right' }> = [
      { label: 'Medication', align: 'left' },
      { label: 'Dose & Route', align: 'left' },
      { label: 'Order Type', align: 'left' },
      { label: 'Supply', align: 'right' },
      { label: 'Day-1 Dose', align: 'right' },
    ];

    return (
      <div className="space-y-6">
        {/* Clinical Case Header Banner */}
        <section
          aria-labelledby="clinical-case-heading"
          className="overflow-hidden rounded-2xl border border-[#1E384C] bg-[#0F2537] text-[#F2F8F9] shadow-[0_6px_22px_rgba(15,37,55,0.12)]"
        >
          <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#9DB4C4]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#5EEAD4]">
                  <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Hospital Staff &amp; Clinical Discharge Console
                </span>
                <span aria-hidden="true">·</span>
                <span>{formattedDate}</span>
              </div>
              <h1
                id="clinical-case-heading"
                className="font-display text-balance text-[clamp(1.45rem,3vw,1.95rem)] font-semibold leading-tight tracking-tight text-white"
              >
                {summary.patientName}
              </h1>
              <p className="text-xs sm:text-sm text-[#B8CCD9]">
                {summary.hospitalName}
                <span className="mx-2 text-[#47647A]" aria-hidden="true">·</span>
                Discharged <span className="font-mono tabular-nums text-white">{summary.dischargeDate}</span>
                <span className="mx-2 text-[#47647A]" aria-hidden="true">·</span>
                <span className="font-semibold text-[#5EEAD4]">
                  {hasConfirmedSummary && !summary.isSample
                    ? 'Verified discharge record'
                    : 'Sample clinical preview'}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onChangeWorkspaceView && (
                <button
                  type="button"
                  onClick={() => onChangeWorkspaceView('patient-family')}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#2A4963] bg-[#16324A] px-3.5 text-xs font-semibold text-[#D6E4EE] hover:bg-[#1E3F5B] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <HeartHandshake className="h-3.5 w-3.5 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
                  Family view
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#128484] transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                Upload / Extract Case
              </button>
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#2A4963] bg-transparent px-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#16324A] transition-colors whitespace-nowrap cursor-pointer"
              >
                Care Plan
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* 4-Column Tabular Clinical Metric Strip (Hairline Dividers, Zero Nested Cards) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[#1E384C] bg-[#0B1D2C]/80 divide-y lg:divide-y-0 divide-x divide-[#1E384C]">
            <div className="px-5 py-3.5">
              <p className="text-[11px] font-medium text-[#8FA8BA]">Day-1 Adherence</p>
              <p className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {adherencePct}%
                <span className="ml-2 text-xs font-normal text-[#8FA8BA]">
                  ({completedTaskCount}/{totalTasks})
                </span>
              </p>
            </div>
            <div className="px-5 py-3.5">
              <p className="text-[11px] font-medium text-[#8FA8BA]">Reconciled Meds</p>
              <p className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {summary.medications.length}
                <span className="ml-2 text-xs font-normal text-[#5EEAD4]">
                  {summary.medications.filter((m) => m.status === 'new').length} new
                </span>
              </p>
            </div>
            <div className="px-5 py-3.5">
              <p className="text-[11px] font-medium text-[#8FA8BA]">Supply &amp; Refill Risk</p>
              <p
                className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                  lowSupplyCount > 0 ? 'text-[#FBBF24]' : 'text-[#5EEAD4]'
                }`}
              >
                {lowSupplyCount}
                <span className="ml-2 text-xs font-normal text-[#8FA8BA]">
                  {lowSupplyCount === 1 ? 'item low' : 'items low'}
                </span>
              </p>
            </div>
            <div className="px-5 py-3.5">
              <p className="text-[11px] font-medium text-[#8FA8BA]">Open Escalations</p>
              <p
                className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                  openEscalations.length > 0 ? 'text-[#F87171]' : 'text-[#5EEAD4]'
                }`}
              >
                {openEscalations.length}
                <span className="ml-2 text-xs font-normal text-[#8FA8BA]">
                  · {linkedCaregiverCount} linked
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Primary Clinical Table: Medication Reconciliation & Day-1 Verification */}
        <section aria-labelledby="med-reconciliation-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="med-reconciliation-heading"
                className="font-display text-base sm:text-lg font-semibold text-[#0F2537]"
              >
                Medication Reconciliation &amp; Day-1 Administration
              </h2>
              <p className="text-xs sm:text-sm text-[#5B7083]">
                Live orders from the active discharge summary. Check off verified doses or jump to supply management.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => onNavigate('reminders')}>
                <Package className="h-3.5 w-3.5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                Refills &amp; Schedules
              </Button>
            </div>
          </div>

          <DataTable
            headers={medHeaders}
            caption="Active patient medication reconciliation orders"
          >
            {clinicalMedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#5B7083]">
                  No medications extracted yet. Upload a discharge summary to populate orders.
                </td>
              </tr>
            ) : (
              clinicalMedRows.map((row) => (
                <tr key={row.med.id} className="hover:bg-[#F4FAF8]/70 transition-colors">
                  <td className="px-4 py-3 align-top">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F2537] break-words" lang="en">
                        {row.med.name}
                      </p>
                      {row.med.plainPurpose && (
                        <p className="text-xs text-[#5B7083] truncate max-w-[260px]">
                          {row.med.plainPurpose}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <p className="font-medium text-[#0F2537] text-xs sm:text-sm">{row.med.dose}</p>
                    <p className="text-xs text-[#5B7083]">
                      {row.med.howToTake || row.med.timingLabel}
                    </p>
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    <span
                      className={`text-xs font-semibold ${
                        row.med.status === 'new'
                          ? 'text-[#0D6E6E]'
                          : row.med.status === 'short-course'
                          ? 'text-[#B45309]'
                          : 'text-[#5B7083]'
                      }`}
                    >
                      {row.med.status === 'new'
                        ? 'New Rx'
                        : row.med.status === 'short-course'
                        ? 'Short Course'
                        : 'Continued'}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        row.isOut
                          ? 'text-[#D14338]'
                          : row.isLow
                          ? 'text-[#B45309]'
                          : 'text-[#0F766E]'
                      }`}
                    >
                      {row.supplyRemaining} {row.supplyUnit}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    {row.firstChecklistKey ? (
                      <button
                        type="button"
                        onClick={() => onToggleTask(row.firstChecklistKey!)}
                        className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                          row.checkedCount >= row.totalDoses && row.totalDoses > 0
                            ? 'border-[#B7E1DC] bg-[#E6F5F3] text-[#0D6E6E]'
                            : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {row.checkedCount}/{row.totalDoses}
                      </button>
                    ) : (
                      <span className="font-mono text-xs text-[#5B7083]">PRN</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </DataTable>
        </section>

        {/* 2-Column Clinical Coordination Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Follow-Up Schedule, Unresolved Questions & Handover Readiness */}
          <Card className="lg:col-span-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#EBF5F2] pb-3.5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F2537]">
                  Follow-Up &amp; Discharge Readiness
                </h2>
                <p className="text-xs text-[#5B7083]">
                  Scheduled clinical visits and open patient questions
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAskBeforeLeaving}
                className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer shrink-0"
              >
                Questions ({unresolvedAskCount})
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              {summary.followUps.length > 0 ? (
                <ul className="divide-y divide-[#EBF5F2]">
                  {summary.followUps.map((fu) => (
                    <li key={fu.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F2537] break-words">
                          {fu.provider}
                        </p>
                        <p className="text-xs text-[#5B7083] break-words">{fu.specialty}</p>
                        <p className="mt-0.5 text-xs text-[#5B7083] break-words">{fu.location}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0D6E6E] shrink-0">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {fu.when}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#5B7083]">No follow-up appointments recorded yet.</p>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-[#EBF5F2] pt-3.5">
                <Button variant="subtle" size="sm" onClick={() => onNavigate('home-nurse')}>
                  <Stethoscope className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Home Nurse Coordination
                </Button>
                <Button variant="secondary" size="sm" onClick={() => onNavigate('caregiver')}>
                  <Users className="h-3.5 w-3.5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                  Caregiver Access ({linkedCaregiverCount})
                </Button>
              </div>
            </div>
          </Card>

          {/* Right: Escalations & Recent Family Handover Notes */}
          <Card className="lg:col-span-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#EBF5F2] pb-3.5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F2537]">
                  Escalations &amp; Family Handover Feed
                </h2>
                <p className="text-xs text-[#5B7083]">
                  Unacknowledged red-flag alerts and latest caregiver messages
                </p>
              </div>
              {onOpenReportProblem && (
                <button
                  type="button"
                  onClick={onOpenReportProblem}
                  className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#D14338] hover:underline whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Log Alert
                </button>
              )}
            </div>

            <div className="space-y-4">
              {openEscalations.length > 0 ? (
                <ul className="space-y-2">
                  {openEscalations.slice(0, 3).map((alert) => (
                    <li
                      key={alert.id}
                      className="flex items-start gap-2.5 rounded-xl border border-[#F9C9C4] bg-[#FFF2F0] px-3.5 py-2.5 text-xs text-[#9E241C]"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#D14338]" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold break-words">
                          {alert.reportedItem || 'Urgent symptom reported'}
                        </p>
                        <p className="mt-0.5 text-[#7F1D1D] break-words">
                          {alert.reportedByName || 'Family caregiver'} ·{' '}
                          {alert.createdAtMs
                            ? new Date(alert.createdAtMs).toLocaleTimeString(dateLocale, {
                                hour: 'numeric',
                                minute: '2-digit',
                              })
                            : 'Just now'}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center gap-2.5 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-3.5 py-2.5 text-xs font-medium text-[#095555]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                  No unacknowledged escalation alerts for this case.
                </div>
              )}

              <div className="border-t border-[#EBF5F2] pt-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#344B5E]">
                    Latest Care Team / Family Note
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenChatDrawer
                        ? onOpenChatDrawer()
                        : onOpenFamilyJournal
                        ? onOpenFamilyJournal()
                        : onNavigate('caregiver')
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Open Full Thread
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>

                {latestFamilyNote ? (
                  <p className="text-sm leading-relaxed text-[#344B5E] line-clamp-2 break-words">
                    <span className="font-semibold text-[#0F2537]">{latestFamilyNote.author}</span>
                    <span className="mx-1.5 text-[#C2D9D3]" aria-hidden="true">·</span>
                    <span className="font-mono text-xs text-[#5B7083] tabular-nums">
                      {latestFamilyNote.createdAtMs
                        ? new Date(latestFamilyNote.createdAtMs).toLocaleTimeString(dateLocale, {
                            hour: 'numeric',
                            minute: '2-digit',
                          })
                        : latestFamilyNote.timestamp}
                    </span>
                    <span className="mx-1.5 text-[#C2D9D3]" aria-hidden="true">—</span>
                    <span>{latestFamilyNote.text}</span>
                  </p>
                ) : (
                  <p className="text-xs text-[#5B7083]">
                    No handover notes posted yet. Open the care thread to leave shift instructions.
                  </p>
                )}

                {contacts.length > 0 && (
                  <p className="text-xs text-[#5B7083] pt-1">
                    Primary care directory: <span className="font-medium text-[#0F2537]">{contacts[0].name}</span>{' '}
                    <span className="font-mono tabular-nums text-[#0D6E6E]">({contacts[0].phone})</span>
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        <SampleNotice
          summary={summary}
          language={language}
          onUploadClick={() => onNavigate('upload')}
        />
      </div>
    );
  }

  // =========================================================================
  // PATIENTS & FAMILIES PORTAL (Complete 9-Module Care Portal)
  // =========================================================================
  const portalTabs: Array<{
    id: PatientPortalTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
    urgent?: boolean;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'library',
      label: 'Summary Library',
      icon: FolderOpen,
      count: savedSummaries.length > 0 ? savedSummaries.length : undefined,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      count: notificationCount > 0 ? notificationCount : undefined,
      urgent: openEscalations.length > 0 || activeReminderAlerts.some((a) => a.phase === 'due'),
    },
    { id: 'history', label: 'Care History', icon: History },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Greeting Header + Primary Upload Action */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#5B7083]">
            {formattedDate} · {summary.patientName}
          </p>
          <h1 className="font-display text-balance text-[clamp(1.65rem,3.6vw,2.15rem)] font-semibold leading-tight tracking-tight text-[#0F2537]">
            {greetingHeading}
          </h1>
          <p className="pt-0.5 text-sm text-[#5B7083] tabular-nums">
            <span className="font-semibold text-[#0D6E6E]">
              {doneToday.count}
            </span>{' '}
            {doneToday.suffix}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onChangeWorkspaceView && (
            <button
              type="button"
              onClick={() => onChangeWorkspaceView('hospital-staff')}
              className="lg:hidden inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#344B5E] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
              Clinical view
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex min-h-[42px] flex-1 sm:flex-initial shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-4 text-sm font-semibold text-white hover:bg-[#095555] shadow-[0_1px_2px_rgba(13,110,110,0.18)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            {copy.uploadSummary}
          </button>
        </div>
      </header>

      {/* 2. Portal Section Navigation Bar */}
      <nav
        aria-label="Patient portal sections"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-1.5 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
      >
        {portalTabs.map((tab) => {
          const Icon = tab.icon;
          const active = portalTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPortalTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0D6E6E] text-white'
                  : 'text-[#344B5E] hover:bg-[#F4FAF8] hover:text-[#0F2537]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-white/20 text-white'
                      : tab.urgent
                      ? 'bg-[#FFF2F0] text-[#D14338]'
                      : 'bg-[#E6F5F3] text-[#0D6E6E]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* 3. Active Portal Tab Content */}
      {portalTab === 'library' ? (
        <SummaryLibraryPanel
          activeSummary={summary}
          savedSummaries={savedSummaries}
          canDeleteSummary={userProfile?.role === 'patient'}
          onSelectSummary={onSelectSavedSummary}
          onDeleteSummary={onDeleteSavedSummary}
          onNavigate={onNavigate}
        />
      ) : portalTab === 'notifications' ? (
        <NotificationCentrePanel
          summary={summary}
          alerts={alerts}
          activeReminderAlerts={activeReminderAlerts}
          askBeforeLeavingItems={askBeforeLeavingItems}
          unreadChatCount={unreadChatCount}
          onAcknowledgeAlert={onAcknowledgeAlert}
          onReminderAction={onReminderAction}
          onOpenChatDrawer={onOpenChatDrawer}
          onOpenAskBeforeLeaving={onOpenAskBeforeLeaving}
          onNavigate={onNavigate}
        />
      ) : portalTab === 'history' ? (
        <CareHistoryPanel
          savedSummaries={savedSummaries}
          reminderSchedule={reminderSchedule}
          notes={notes}
          alerts={alerts}
          homeNurseRequests={homeNurseRequests}
          askBeforeLeavingItems={askBeforeLeavingItems}
        />
      ) : (
        /* OVERVIEW TAB */
        <div className="space-y-6">
          {/* Patient Profile Summary */}
          <PatientProfileCard
            userProfile={userProfile}
            summary={summary}
            hasConfirmedSummary={hasConfirmedSummary}
            onUpdateDisplayName={onUpdateDisplayName}
            onNavigate={onNavigate}
          />

          {/* Current Care Status Strip (Clean Single-Surface 4-Metric Bar) */}
          <section
            aria-label="Current care status"
            className="grid grid-cols-2 lg:grid-cols-4 overflow-hidden rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] divide-y lg:divide-y-0 divide-x divide-[#EBF5F2] shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
          >
            <div className="px-4 py-3.5 sm:px-5">
              <p className="text-[11px] font-medium text-[#5B7083]">Care status</p>
              <p className="mt-1 font-display text-sm sm:text-base font-semibold text-[#0F2537]">
                {hasConfirmedSummary && !summary.isSample ? 'Active plan' : 'Sample mode'}
              </p>
              <p className="text-xs text-[#0D6E6E] font-mono tabular-nums">
                {adherencePct}% done today
              </p>
            </div>

            <button
              type="button"
              onClick={() => setTimelineFilter('pending')}
              className="px-4 py-3.5 sm:px-5 text-left hover:bg-[#F4FAF8] transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#5B7083]">Pending tasks</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#0F2537] tabular-nums">
                {pendingTaskCount}
              </p>
              <p className="text-xs text-[#5B7083] truncate">
                of {todayTimeline.length} scheduled today
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('caregiver')}
              className="px-4 py-3.5 sm:px-5 text-left hover:bg-[#F4FAF8] transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#5B7083]">Family access</p>
              <p className="mt-1 font-display text-sm sm:text-base font-semibold text-[#0F2537] truncate">
                {userProfile?.role === 'caregiver'
                  ? linkedPatients.length > 0
                    ? `${linkedPatients.length} patient${linkedPatients.length > 1 ? 's' : ''}`
                    : 'Not linked'
                  : linkedCaregiverCount > 0
                  ? `${linkedCaregiverCount} caregiver${linkedCaregiverCount > 1 ? 's' : ''}`
                  : 'Private only'}
              </p>
              <p className="text-xs text-[#0D6E6E]">
                {userProfile ? 'Manage connections' : 'Sign in to share'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPortalTab('notifications')}
              className="px-4 py-3.5 sm:px-5 text-left hover:bg-[#F4FAF8] transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-[#5B7083]">Notification centre</p>
              <p
                className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                  openEscalations.length > 0 ? 'text-[#D14338]' : 'text-[#0D6E6E]'
                }`}
              >
                {notificationCount}
              </p>
              <p className="text-xs text-[#5B7083] truncate">
                {openEscalations.length > 0
                  ? `${openEscalations.length} alert${openEscalations.length > 1 ? 's' : ''} open`
                  : lowSupplyCount > 0
                  ? `${lowSupplyCount} low supply`
                  : 'All clear'}
              </p>
            </button>
          </section>

          {/* Two-Column Family Care Workspace */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-7 lg:items-start">
            {/* Left Primary Column */}
            <div className="lg:col-span-7 space-y-6">
              {/* Focal Anchor: Next Scheduled Medicine */}
              <section
                aria-labelledby="next-medicine-heading"
                className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-6 sm:p-7 space-y-5 shadow-[0_1px_3px_rgba(15,37,55,0.03)]"
              >
                <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                  <span
                    id="next-medicine-heading"
                    className="inline-flex items-center gap-1.5 text-[#0D6E6E]"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {copy.nextMedicine}
                  </span>

                  {nextMedicine && countdown && (
                    <span
                      className={`font-mono tabular-nums ${
                        countdown.isDueNow ? 'text-[#D14338]' : 'text-[#B45309]'
                      }`}
                    >
                      {countdown.label}
                    </span>
                  )}
                </div>

                {nextMedicine ? (
                  <>
                    <div className="space-y-1.5">
                      <p
                        lang="en"
                        className="font-display text-[clamp(1.5rem,3.4vw,2rem)] font-semibold leading-tight text-[#0F2537] break-words"
                      >
                        {nextMedicine.medicineName}
                      </p>
                      <p className="text-sm sm:text-base text-[#344B5E] break-words">
                        {nextMedicine.dose}
                        {nextMedicine.howToTake ? ` · ${nextMedicine.howToTake}` : ''}
                      </p>
                      <p className="pt-1 font-mono text-sm font-semibold tabular-nums text-[#0D6E6E]">
                        {nextMedicine.timeLabel}
                        <span className="font-sans font-medium text-[#5B7083]">
                          {nextMedicine.isTomorrow ? ` · ${copy.tomorrow}` : ` · ${copy.today}`}
                        </span>
                      </p>
                    </div>

                    {nextMedicine.needsDoctorCheck && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-[#F3D8A8] bg-[#FEF8EC] px-3.5 py-2.5 text-xs text-[#6B3F0B]"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                        <span>
                          One or more fields are marked <strong>&ldquo;Ask your doctor&rdquo;</strong>. Confirm exact dose and timing on your discharge paper before taking.
                        </span>
                      </div>
                    )}

                    {recentSlide ? (
                      <SlidePillConfirm
                        confirmed
                        confirmedLabel={`${copy.takenPrefix} · ${recentSlide.medicineName}`}
                        onConfirm={() => {}}
                        onUndo={() => {
                          const undoKey = recentSlide.key;
                          setRecentSlide(null);
                          onToggleTask(undoKey);
                        }}
                      />
                    ) : nextMedicine.checklistKey && !nextMedicine.isTomorrow ? (
                      <SlidePillConfirm
                        key={nextMedicine.id}
                        label={copy.slidePillLabel}
                        confirmedLabel={`${copy.takenPrefix} · ${nextMedicine.medicineName}`}
                        onConfirm={() => {
                          const key = nextMedicine.checklistKey!;
                          setRecentSlide({
                            key,
                            medicineName: nextMedicine.medicineName,
                          });
                          onToggleTask(key);
                        }}
                      />
                    ) : null}

                    {/* Quiet Borderless Secondary Links */}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#EBF5F2] pt-4 text-sm">
                      <button
                        type="button"
                        onClick={() => onNavigate('reminders')}
                        className="min-h-[36px] font-semibold text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {copy.setReminderTimes}
                      </button>
                      <span aria-hidden="true" className="text-[#C2D9D3]">·</span>
                      <button
                        type="button"
                        onClick={() => onNavigate('care-plan')}
                        className="min-h-[36px] font-semibold text-[#344B5E] hover:text-[#0F2537] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {copy.viewCarePlan}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm sm:text-base leading-relaxed text-[#344B5E]">
                      {copy.noNextMedicine}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('care-plan')}
                      className="inline-flex min-h-[42px] items-center gap-1.5 text-sm font-semibold text-[#0D6E6E] hover:underline cursor-pointer"
                    >
                      {copy.openCarePlan}
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </section>

              {/* Upcoming Follow-Up Appointments */}
              <UpcomingFollowUpsCard summary={summary} onNavigate={onNavigate} />

              {/* Patient-Caregiver Connections */}
              <CaregiverConnectionsCard
                userProfile={userProfile}
                linkedCaregivers={linkedCaregivers}
                linkedPatients={linkedPatients}
                activePatientId={activePatientId}
                invites={invites}
                inviteBusy={inviteBusy}
                inviteError={inviteError}
                onCreateInvite={onCreateInvite}
                onSelectPatient={onSelectPatient}
                onNavigate={onNavigate}
              />

              {/* Compact Family Care Chat Strip */}
              <section
                aria-label={copy.familyChatTitle}
                className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquareText
                      className="h-4 w-4 shrink-0 text-[#0D6E6E]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-sm font-semibold text-[#0F2537] truncate">
                      {copy.familyChatTitle}
                    </h2>
                    {unreadChatCount > 0 && (
                      <span className="font-mono text-xs font-semibold text-[#D14338] tabular-nums whitespace-nowrap">
                        {copy.newMessages(unreadChatCount)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenChatDrawer
                        ? onOpenChatDrawer()
                        : onOpenFamilyJournal
                        ? onOpenFamilyJournal()
                        : onNavigate('caregiver')
                    }
                    className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    {copy.openChat}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>

                {latestFamilyNote ? (
                  <p className="text-sm leading-relaxed text-[#344B5E] line-clamp-2 break-words">
                    <span className="font-semibold text-[#0F2537]">
                      {latestFamilyNote.author}
                    </span>
                    <span className="mx-1.5 text-[#C2D9D3]" aria-hidden="true">·</span>
                    <span className="font-mono text-xs text-[#5B7083] tabular-nums">
                      {latestFamilyNote.createdAtMs
                        ? new Date(latestFamilyNote.createdAtMs).toLocaleTimeString(dateLocale, {
                            hour: 'numeric',
                            minute: '2-digit',
                          })
                        : latestFamilyNote.timestamp}
                    </span>
                    <span className="mx-1.5 text-[#C2D9D3]" aria-hidden="true">—</span>
                    <span>{latestFamilyNote.text}</span>
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm text-[#5B7083]">
                    {copy.chatEmptyHint}
                  </p>
                )}

                {canQuickPostNote && onQuickAddNote ? (
                  <form
                    onSubmit={(e) => void handleQuickChatSubmit(e)}
                    className="flex items-center gap-2"
                  >
                    <label htmlFor="home-quick-chat-input" className="sr-only">
                      {copy.quickNotePlaceholder}
                    </label>
                    <input
                      id="home-quick-chat-input"
                      type="text"
                      maxLength={500}
                      value={quickChatText}
                      onChange={(e) => setQuickChatText(e.target.value)}
                      placeholder={copy.quickNotePlaceholder}
                      className="min-h-[42px] flex-1 min-w-0 rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] px-3.5 text-sm text-[#0F2537] placeholder:text-[#5B7083] focus:border-[#0D6E6E] focus:bg-[#FFFFFF] transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={quickSending || !quickChatText.trim()}
                      aria-label="Send quick family note"
                      className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#0D6E6E] px-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#095555] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      {quickSending ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenChatDrawer
                        ? onOpenChatDrawer()
                        : onOpenFamilyJournal
                        ? onOpenFamilyJournal()
                        : onNavigate('caregiver')
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#0D6E6E] hover:underline cursor-pointer"
                  >
                    {copy.writeFamilyNote}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </section>
            </div>

            {/* Right Column: Today's Medicine Timeline & Pending Care Checklist + Quick Tools */}
            <div className="lg:col-span-5 space-y-6">
              <section
                aria-labelledby="todays-timeline-heading"
                className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#EBF5F2] pb-3.5">
                  <h2
                    id="todays-timeline-heading"
                    className="font-display text-base font-semibold text-[#0F2537]"
                  >
                    {copy.todaysTimeline}
                  </h2>
                  <div className="flex items-center gap-1 rounded-lg bg-[#F4FAF8] p-0.5 border border-[#DCEAE6]">
                    <button
                      type="button"
                      onClick={() => setTimelineFilter('all')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        timelineFilter === 'all'
                          ? 'bg-[#FFFFFF] text-[#0D6E6E] shadow-xs'
                          : 'text-[#5B7083] hover:text-[#0F2537]'
                      }`}
                    >
                      All ({todayTimeline.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimelineFilter('pending')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        timelineFilter === 'pending'
                          ? 'bg-[#FFFFFF] text-[#0D6E6E] shadow-xs'
                          : 'text-[#5B7083] hover:text-[#0F2537]'
                      }`}
                    >
                      Pending ({pendingTaskCount})
                    </button>
                  </div>
                </div>

                {visibleTimeline.length === 0 ? (
                  <p className="py-4 text-sm text-[#5B7083]">
                    {timelineFilter === 'pending' && todayTimeline.length > 0
                      ? 'All scheduled doses and care steps for today are checked off.'
                      : copy.noStepsYet}
                  </p>
                ) : (
                  <>
                    <ol className="divide-y divide-[#EBF5F2]">
                      {visibleTimeline.map((item) => {
                        const justChecked = Boolean(justCheckedKeys[item.key]);
                        return (
                          <li key={item.key} className="py-1.5 first:pt-0 last:pb-0">
                            <button
                              type="button"
                              onClick={() => onToggleTask(item.key)}
                              aria-pressed={item.checked}
                              aria-label={`${item.checked ? 'Uncheck' : 'Check'} ${item.title} at ${item.timeLabel}`}
                              className={`group relative overflow-hidden flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all duration-300 ease-out active:scale-[0.985] cursor-pointer ${
                                item.checked ? 'bg-[#E6F5F3]/80' : 'hover:bg-[#F4FAF8]'
                              }`}
                            >
                              {justChecked && (
                                <span
                                  aria-hidden="true"
                                  className="dose-row-sweep pointer-events-none absolute inset-0 rounded-xl"
                                />
                              )}
                              <AnimatedCheckmark
                                checked={item.checked}
                                justChecked={justChecked}
                                shape="circle"
                              />

                              <div className="relative z-10 min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                                  <p
                                    className={`text-sm sm:text-[0.95rem] font-semibold leading-snug break-words transition-colors duration-300 ${
                                      item.checked
                                        ? 'text-[#5B7083] line-through decoration-[#0D6E6E]/55'
                                        : 'text-[#0F2537]'
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums shrink-0">
                                    {item.checked && (
                                      <span
                                        className={`font-sans text-[11px] font-semibold text-[#0D6E6E] ${
                                          justChecked ? 'dose-badge-enter' : ''
                                        }`}
                                      >
                                        {copy.takenPrefix} ·
                                      </span>
                                    )}
                                    <span
                                      className={`transition-colors duration-300 ${
                                        item.checked ? 'text-[#5B7083]' : 'text-[#B45309]'
                                      }`}
                                    >
                                      {item.timeLabel}
                                    </span>
                                  </span>
                                </div>
                                {item.detail && (
                                  <p
                                    className={`mt-0.5 text-xs sm:text-sm truncate transition-opacity duration-300 ${
                                      item.checked ? 'text-[#5B7083]/80' : 'text-[#5B7083]'
                                    }`}
                                  >
                                    {item.detail}
                                  </p>
                                )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    {hiddenCount > 0 && (
                      <div className="border-t border-[#EBF5F2] pt-2">
                        <button
                          type="button"
                          onClick={() => setShowAllTimeline((prev) => !prev)}
                          className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-[#0D6E6E] hover:bg-[#F4FAF8] transition-colors cursor-pointer"
                        >
                          {showAllTimeline ? (
                            <>
                              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {copy.showFewer}
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {copy.showMore(hiddenCount)}
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </>
                )}

                <div className="border-t border-[#EBF5F2] pt-3 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate('care-plan')}
                    className="font-semibold text-[#0D6E6E] hover:underline cursor-pointer"
                  >
                    {copy.fullPlan} →
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab('history')}
                    className="font-semibold text-[#5B7083] hover:text-[#0F2537] cursor-pointer"
                  >
                    View care history
                  </button>
                </div>
              </section>

              {/* Quiet Minimal Action List: Summary Library, 2 AM Drill & Ask Before You Leave */}
              <section
                aria-label="Care tools and hospital questions"
                className="overflow-hidden rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] divide-y divide-[#EBF5F2] shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
              >
                <button
                  type="button"
                  onClick={() => setPortalTab('library')}
                  className="group flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-[#F4FAF8] cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <FolderOpen className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-[#0F2537]">
                        Discharge Summary Library
                      </span>
                      <span className="block text-xs text-[#5B7083]">
                        {savedSummaries.length > 0
                          ? `${savedSummaries.length} saved document${savedSummaries.length === 1 ? '' : 's'} with original previews`
                          : 'View original discharge document and extracted items'}
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#5B7083] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#0D6E6E]"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('drill')}
                  className="group flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-[#F4FAF8] cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Moon className="h-4 w-4 shrink-0 text-[#0D6E6E]" strokeWidth={2} aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-[#0F2537]">
                        {copy.drillTitle}
                      </span>
                      <span className="block text-xs text-[#5B7083]">
                        {copy.drillSub}
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#5B7083] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#0D6E6E]"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={onOpenAskBeforeLeaving}
                  className="group flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors hover:bg-[#F4FAF8] cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <ClipboardList
                      className="h-4 w-4 shrink-0 text-[#0D6E6E]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-[#0F2537]">
                        {copy.askTitle}
                      </span>
                      <span className="block text-xs text-[#5B7083]">
                        {unresolvedAskCount > 0
                          ? copy.askSubCount(unresolvedAskCount)
                          : copy.askSubDefault}
                      </span>
                    </div>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#5B7083] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#0D6E6E]"
                    aria-hidden="true"
                  />
                </button>
              </section>

              {!summary.isSample && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      void Promise.resolve(onLoadSample())
                        .then(() => onNavigate('care-plan'))
                        .catch(() => {});
                    }}
                    className="min-h-[36px] text-xs font-semibold text-[#5B7083] hover:text-[#0F2537] hover:underline cursor-pointer"
                  >
                    {copy.loadSampleSummary}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quiet Sample Notice if viewing demonstration summary */}
      <SampleNotice
        summary={summary}
        language={language}
        onUploadClick={() => onNavigate('upload')}
      />
    </div>
  );
}
