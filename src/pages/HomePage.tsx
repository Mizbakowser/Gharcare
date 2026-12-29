import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileUp,
  Loader2,
  MessageSquareText,
  Moon,
  Send,
} from 'lucide-react';
import type {
  CaregiverNote,
  DischargeSummary,
  PageId,
  ReminderScheduleRecord,
  UserProfile,
} from '../types/gharcare';
import { SampleNotice } from '../components/SampleNotice';
import { SlidePillConfirm } from '../components/SlidePillConfirm';
import {
  AnimatedCheckmark,
  useJustCheckedKeys,
} from '../components/AnimatedCheckmark';
import { buildMedicationTimeline, formatHourLabel } from '../utils/medicationTimeline';
import { buildDayByDayPlan } from '../utils/carePlanDays';
import { formatTime12h, toLocalDateIso } from '../utils/reminders';

interface HomePageProps {
  summary: DischargeSummary;
  userProfile: UserProfile | null;
  reminderSchedule: ReminderScheduleRecord | null;
  checkedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  completedTaskCount: number;
  totalTaskCount?: number;
  unresolvedAskCount: number;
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

const DEFAULT_TIMELINE_VISIBLE = 5;

function getGreetingPrefix(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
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

function formatCountdown(diffMs: number): { label: string; isDueNow: boolean } {
  if (diffMs <= 60_000) {
    return { label: 'Due now', isDueNow: true };
  }
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return { label: `In ${minutes}m`, isDueNow: false };
  }
  if (minutes === 0) {
    return { label: `In ${hours}h`, isDueNow: false };
  }
  return { label: `In ${hours}h ${minutes}m`, isDueNow: false };
}

export function HomePage({
  summary,
  userProfile,
  reminderSchedule,
  checkedTasks,
  onToggleTask,
  completedTaskCount,
  totalTaskCount,
  unresolvedAskCount,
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
    ? `${getGreetingPrefix(now)}, ${firstName}`
    : getGreetingPrefix(now);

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

          if (!takenToday && todayTargetMs >= nowMs - 10 * 60_000) {
            candidates.push({
              id: `${rem.id}_${timeStr}`,
              checklistKey,
              medicineName: rem.medicineName,
              dose: rem.dose || matchedMed?.dose || '',
              howToTake: matchedMed?.howToTake || matchedMed?.timingLabel || '',
              timeLabel: formatTime12h(timeStr),
              targetMs: todayTargetMs,
              isTomorrow: false,
            });
          } else {
            candidates.push({
              id: `${rem.id}_${timeStr}_tmrw`,
              checklistKey,
              medicineName: rem.medicineName,
              dose: rem.dose || matchedMed?.dose || '',
              howToTake: matchedMed?.howToTake || matchedMed?.timingLabel || '',
              timeLabel: formatTime12h(timeStr),
              targetMs: todayTargetMs + oneDayMs,
              isTomorrow: true,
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

          if (!isChecked && todayTargetMs >= nowMs - 15 * 60_000) {
            candidates.push({
              id: dose.id,
              checklistKey: dose.checklistKey,
              medicineName: row.medication.name,
              dose: row.medication.dose,
              howToTake: row.medication.howToTake || row.medication.timingLabel,
              timeLabel: formatHourLabel(dose.hour, false),
              targetMs: todayTargetMs,
              isTomorrow: false,
            });
          } else {
            candidates.push({
              id: `${dose.id}_tmrw`,
              checklistKey: dose.checklistKey,
              medicineName: row.medication.name,
              dose: row.medication.dose,
              howToTake: row.medication.howToTake || row.medication.timingLabel,
              timeLabel: formatHourLabel(dose.hour, false),
              targetMs: todayTargetMs + oneDayMs,
              isTomorrow: true,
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
            timeLabel: 'As needed',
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
            ? 'Morning'
            : item.slot === 'afternoon'
            ? 'Afternoon'
            : item.slot === 'evening'
            ? 'Evening'
            : 'Anytime';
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
  }, [timelineRows, reminderSchedule, summary, checkedTasks]);

  const visibleTimeline = showAllTimeline
    ? todayTimeline
    : todayTimeline.slice(0, DEFAULT_TIMELINE_VISIBLE);
  const hiddenCount = Math.max(0, todayTimeline.length - DEFAULT_TIMELINE_VISIBLE);

  const countdown = nextMedicine
    ? formatCountdown(nextMedicine.targetMs - nowMs)
    : null;

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="space-y-9">
      {/* 1. Minimal Editorial Greeting */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#64748B]">
            {formattedDate} · {summary.patientName}
          </p>
          <h1 className="font-display text-balance text-[clamp(1.75rem,4vw,2.3rem)] font-semibold leading-tight tracking-tight text-[#0F172A]">
            {greetingHeading}
          </h1>
          <p className="pt-0.5 text-sm text-[#64748B] tabular-nums">
            <span className="font-semibold text-[#1652A8]">
              {completedTaskCount} of {totalTasks}
            </span>{' '}
            done today
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex min-h-[42px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:border-[#1652A8] hover:text-[#1652A8] transition-colors whitespace-nowrap cursor-pointer"
        >
          <FileUp className="h-4 w-4 shrink-0 text-[#1652A8]" aria-hidden="true" />
          Upload summary
        </button>
      </header>

      {/* 2. Calm Two-Column Minimal Workspace */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-start">
        {/* Left Primary Column: Single Focal Anchor (Next Medicine) + Quiet Actions + Compact Chat */}
        <div className="lg:col-span-7 space-y-7">
          {/* Focal Anchor: Next Medicine */}
          <section
            aria-labelledby="next-medicine-heading"
            className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 sm:p-7 space-y-6"
          >
            <div className="flex items-center justify-between gap-3 text-xs font-semibold">
              <span id="next-medicine-heading" className="text-[#64748B]">
                Next medicine
              </span>

              {nextMedicine && countdown && (
                <span
                  className={`font-mono tabular-nums ${
                    countdown.isDueNow ? 'text-[#DC2626]' : 'text-[#B45309]'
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
                    className="font-display text-[clamp(1.6rem,3.8vw,2.15rem)] font-semibold leading-tight text-[#0F172A] break-words"
                  >
                    {nextMedicine.medicineName}
                  </p>
                  <p className="text-sm sm:text-base text-[#334155] break-words">
                    {nextMedicine.dose}
                    {nextMedicine.howToTake ? ` · ${nextMedicine.howToTake}` : ''}
                  </p>
                  <p className="pt-1 font-mono text-sm font-semibold tabular-nums text-[#1652A8]">
                    {nextMedicine.timeLabel}
                    <span className="font-sans font-medium text-[#64748B]">
                      {nextMedicine.isTomorrow ? ' · Tomorrow' : ' · Today'}
                    </span>
                  </p>
                </div>

                {recentSlide ? (
                  <SlidePillConfirm
                    confirmed
                    confirmedLabel={`Taken · ${recentSlide.medicineName}`}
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
                    label="Slide pill to mark taken"
                    confirmedLabel={`Taken · ${nextMedicine.medicineName}`}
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
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#EDF2F8] pt-4 text-sm">
                  <button
                    type="button"
                    onClick={() => onNavigate('reminders')}
                    className="min-h-[36px] font-semibold text-[#1652A8] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Set reminder times
                  </button>
                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('care-plan')}
                    className="min-h-[36px] font-semibold text-[#334155] hover:text-[#0F172A] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    View Care Plan
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-sm sm:text-base leading-relaxed text-[#334155]">
                  No medicine is scheduled next. Open your Care Plan or upload a discharge summary.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('care-plan')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 text-sm font-semibold text-[#1652A8] hover:underline cursor-pointer"
                >
                  Open Care Plan
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            )}
          </section>

          {/* Quiet Minimal Action List: 2 AM Drill & Ask Before You Leave */}
          <section
            aria-label="Practice and hospital questions"
            className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] divide-y divide-[#EDF2F8]"
          >
            <button
              type="button"
              onClick={() => onNavigate('drill')}
              className="group flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F7FB] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <Moon
                  className="h-4 w-4 shrink-0 text-[#1652A8]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[#0F172A]">
                    2 AM Drill
                  </span>
                  <span className="block text-xs text-[#64748B]">
                    Calm night-mode care practice
                  </span>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#1652A8]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onOpenAskBeforeLeaving}
              className="group flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F7FB] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <ClipboardList
                  className="h-4 w-4 shrink-0 text-[#1652A8]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[#0F172A]">
                    Ask Before You Leave
                  </span>
                  <span className="block text-xs text-[#64748B]">
                    {unresolvedAskCount > 0
                      ? `${unresolvedAskCount} doctor ${unresolvedAskCount === 1 ? 'question' : 'questions'} to confirm`
                      : 'Questions for your doctor'}
                  </span>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#1652A8]"
                aria-hidden="true"
              />
            </button>
          </section>

          {/* Compact, Minimal Family Care Chat Strip (No nested boxes) */}
          <section
            aria-label="Family Care Chat"
            className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquareText
                  className="h-4 w-4 shrink-0 text-[#1652A8]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <h2 className="font-display text-sm font-semibold text-[#0F172A] truncate">
                  Family Care Chat
                </h2>
                {unreadChatCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-[#DC2626] tabular-nums whitespace-nowrap">
                    · {unreadChatCount} new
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
                className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#1652A8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Open chat
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {latestFamilyNote ? (
              <p className="text-sm leading-relaxed text-[#334155] line-clamp-2 break-words">
                <span className="font-semibold text-[#0F172A]">
                  {latestFamilyNote.author}
                </span>
                <span className="mx-1.5 text-[#CBD5E1]" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {latestFamilyNote.createdAtMs
                    ? new Date(latestFamilyNote.createdAtMs).toLocaleTimeString('en-IN', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : latestFamilyNote.timestamp}
                </span>
                <span className="mx-1.5 text-[#CBD5E1]" aria-hidden="true">—</span>
                <span>{latestFamilyNote.text}</span>
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-[#64748B]">
                Share a quick handover or care update with family.
              </p>
            )}

            {canQuickPostNote && onQuickAddNote ? (
              <form
                onSubmit={(e) => void handleQuickChatSubmit(e)}
                className="flex items-center gap-2"
              >
                <label htmlFor="home-quick-chat-input" className="sr-only">
                  Quick family care note
                </label>
                <input
                  id="home-quick-chat-input"
                  type="text"
                  maxLength={500}
                  value={quickChatText}
                  onChange={(e) => setQuickChatText(e.target.value)}
                  placeholder="Write a quick note..."
                  className="min-h-[42px] flex-1 min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] px-3.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1652A8] focus:bg-[#FFFFFF] transition-colors"
                />
                <button
                  type="submit"
                  disabled={quickSending || !quickChatText.trim()}
                  aria-label="Send quick family note"
                  className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#1652A8] px-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#103F85] disabled:opacity-40 transition-colors cursor-pointer"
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
                className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-[#1652A8] hover:underline cursor-pointer"
              >
                Write a family note
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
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
                className="min-h-[36px] text-xs font-semibold text-[#64748B] hover:text-[#0F172A] hover:underline cursor-pointer"
              >
                Load sample summary
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Clean, Scannable Today's Timeline */}
        <section
          aria-labelledby="todays-timeline-heading"
          className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#EDF2F8] pb-3.5">
            <h2
              id="todays-timeline-heading"
              className="font-display text-base font-semibold text-[#0F172A]"
            >
              Today&apos;s timeline
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#1652A8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Full plan
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {visibleTimeline.length === 0 ? (
            <p className="py-4 text-sm text-[#64748B]">
              No steps yet. Upload a discharge summary to see today&apos;s schedule.
            </p>
          ) : (
            <>
              <ol className="divide-y divide-[#EDF2F8]">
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
                          item.checked ? 'bg-[#ECFDF5]/75' : 'hover:bg-[#F5F7FB]'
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
                              lang="en"
                              className={`text-sm sm:text-[0.95rem] font-semibold leading-snug break-words transition-colors duration-300 ${
                                item.checked
                                  ? 'text-[#64748B] line-through decoration-[#0D9488]/55'
                                  : 'text-[#0F172A]'
                              }`}
                            >
                              {item.title}
                            </p>
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums shrink-0">
                              {item.checked && (
                                <span
                                  className={`font-sans text-[11px] font-semibold text-[#0D9488] ${
                                    justChecked ? 'dose-badge-enter' : ''
                                  }`}
                                >
                                  Taken ·
                                </span>
                              )}
                              <span
                                className={`transition-colors duration-300 ${
                                  item.checked ? 'text-[#64748B]' : 'text-[#B45309]'
                                }`}
                              >
                                {item.timeLabel}
                              </span>
                            </span>
                          </div>
                          {item.detail && (
                            <p
                              className={`mt-0.5 text-xs sm:text-sm truncate transition-opacity duration-300 ${
                                item.checked ? 'text-[#64748B]/80' : 'text-[#64748B]'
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
                <div className="border-t border-[#EDF2F8] pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAllTimeline((prev) => !prev)}
                    className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-[#1652A8] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
                  >
                    {showAllTimeline ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Show fewer
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Show {hiddenCount} more
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Quiet Sample Notice if viewing demonstration summary */}
      <SampleNotice summary={summary} onUploadClick={() => onNavigate('upload')} />
    </div>
  );
}
