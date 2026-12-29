import { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  FileUp,
  Loader2,
  MessageSquareText,
  Moon,
  Pill,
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

  const recentFamilyNotes = useMemo(
    () =>
      [...notes]
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0))
        .slice(0, 2),
    [notes]
  );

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
    <div className="space-y-8">
      {/* 1. Clean Homescreen Greeting */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2D9C8] pb-6">
        <div className="space-y-1 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-[#61756F]">
            {formattedDate}
          </p>
          <h1 className="font-display text-balance text-[clamp(1.65rem,4.5vw,2.25rem)] font-semibold leading-tight tracking-tight text-[#142320]">
            {greetingHeading}
          </h1>
          <p className="pt-0.5 text-sm sm:text-base text-[#3D524C] break-words">
            {summary.patientName} ·{' '}
            <span className="font-semibold text-[#145C52]">
              {completedTaskCount} of {totalTasks} done today
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex min-h-[44px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl border border-[#CFC4AE] bg-[#FFFDF9] px-4 text-sm font-semibold text-[#142320] shadow-[0_1px_2px_rgba(17,42,38,0.04)] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap cursor-pointer"
        >
          <FileUp className="h-4 w-4 shrink-0 text-[#145C52]" aria-hidden="true" />
          Upload summary
        </button>
      </header>

      {/* Main Two-Column Laptop Workspace / Ordered Single-Column Phone Flow */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-8 lg:items-start">
        {/* 2. Big, Tactile "Next medicine" Card with Live Countdown & Slide Pill */}
        <section
          aria-labelledby="next-medicine-heading"
          className="lg:col-start-1 lg:col-span-7 lg:row-start-1 rounded-2xl border border-[#DDD3C0] bg-[#FFFDF9] p-5 sm:p-7 space-y-5 shadow-[0_1px_2px_rgba(17,42,38,0.04),0_14px_34px_-18px_rgba(17,42,38,0.14)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#145C52]">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F1ED] text-[#145C52]"
              >
                <Pill className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              </span>
              <span id="next-medicine-heading">Next medicine</span>
            </span>

            {nextMedicine && countdown && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums ${
                  countdown.isDueNow
                    ? 'border-[#F0C4C0] bg-[#FDF0EE] text-[#A62C26]'
                    : 'border-[#E8D1A7] bg-[#FBF2E1] text-[#9A6316]'
                }`}
              >
                <Clock className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                {countdown.label}
              </span>
            )}
          </div>

          {nextMedicine ? (
            <>
              <div className="space-y-1.5">
                <p
                  lang="en"
                  className="font-display text-[clamp(1.55rem,4.2vw,2.15rem)] font-semibold leading-tight text-[#142320] break-words"
                >
                  {nextMedicine.medicineName}
                </p>
                <p className="text-base text-[#3D524C] break-words">
                  {nextMedicine.dose}
                  {nextMedicine.howToTake ? ` · ${nextMedicine.howToTake}` : ''}
                </p>
                <p className="pt-1 font-mono text-lg font-semibold text-[#145C52] tabular-nums">
                  {nextMedicine.timeLabel}
                  <span className="text-[#9A6316]">
                    {nextMedicine.isTomorrow ? ' · Tomorrow' : ' · Today'}
                  </span>
                </p>
              </div>

              <div className="space-y-3 pt-1">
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

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => onNavigate('reminders')}
                    className={`inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 text-sm sm:text-base font-semibold transition-colors cursor-pointer ${
                      nextMedicine.checklistKey && !nextMedicine.isTomorrow && !recentSlide
                        ? 'border border-[#CFC4AE] bg-[#FFFDF9] text-[#142320] hover:bg-[#EFEAE0]'
                        : 'bg-[#145C52] text-[#FFFDF9] hover:bg-[#0E473F]'
                    }`}
                  >
                    <AlarmClock
                      className={`h-4 w-4 shrink-0 ${
                        nextMedicine.checklistKey && !nextMedicine.isTomorrow && !recentSlide
                          ? 'text-[#145C52]'
                          : 'text-[#E5B567]'
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    {nextMedicine.checklistKey && !nextMedicine.isTomorrow
                      ? 'Set times'
                      : 'Set reminder times'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('care-plan')}
                    className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#CFC4AE] bg-[#FFFDF9] px-5 text-sm sm:text-base font-semibold text-[#142320] transition-colors hover:bg-[#EFEAE0] cursor-pointer"
                  >
                    View Care Plan
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-base leading-relaxed text-[#3D524C]">
                No medicine is scheduled next. Open your Care Plan or upload your discharge paper.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#145C52] px-5 text-base font-semibold text-[#FFFDF9] hover:bg-[#0E473F] transition-colors cursor-pointer"
              >
                Open Care Plan
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* 3. Clean, Scannable Today's Timeline */}
        <section
          aria-labelledby="todays-timeline-heading"
          className="lg:col-start-8 lg:col-span-5 lg:row-start-1 lg:row-span-2 rounded-2xl border border-[#E2D9C8] bg-[#FFFDF9] p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(17,42,38,0.03),0_10px_28px_-16px_rgba(17,42,38,0.1)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#EBE3D4] pb-3">
            <h2
              id="todays-timeline-heading"
              className="font-display text-lg font-semibold text-[#142320]"
            >
              Today&apos;s timeline
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="inline-flex min-h-[38px] items-center gap-1 text-sm font-semibold text-[#145C52] hover:underline whitespace-nowrap cursor-pointer"
            >
              Full plan
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {visibleTimeline.length === 0 ? (
            <p className="rounded-xl bg-[#F7F3EC] p-4 text-sm text-[#61756F]">
              No steps yet. Upload a discharge summary to see today&apos;s schedule.
            </p>
          ) : (
            <>
              <ol className="divide-y divide-[#EFEAE0]">
                {visibleTimeline.map((item) => (
                  <li key={item.key} className="py-1.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(item.key)}
                      aria-pressed={item.checked}
                      aria-label={`${item.checked ? 'Uncheck' : 'Check'} ${item.title} at ${item.timeLabel}`}
                      className={`group flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors cursor-pointer ${
                        item.checked ? 'bg-[#E6F1ED]/60' : 'hover:bg-[#F7F3EC]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          item.checked
                            ? 'border-[#145C52] bg-[#145C52] text-[#FFFDF9]'
                            : 'border-[#B9AE9A] bg-[#FFFDF9] group-hover:border-[#145C52]'
                        }`}
                      >
                        {item.checked && <Check className="h-3.5 w-3.5" strokeWidth={2.8} />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                          <p
                            lang="en"
                            className={`text-base font-semibold leading-snug break-words ${
                              item.checked
                                ? 'text-[#61756F] line-through'
                                : 'text-[#142320]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#9A6316] shrink-0">
                            {item.timeLabel}
                          </span>
                        </div>
                        {item.detail && (
                          <p className="mt-0.5 text-sm text-[#61756F] truncate">
                            {item.detail}
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ol>

              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllTimeline((prev) => !prev)}
                  className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2D9C8] bg-[#F7F3EC] text-sm font-semibold text-[#145C52] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
                >
                  {showAllTimeline ? (
                    <>
                      <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Show fewer steps
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Show {hiddenCount} more {hiddenCount === 1 ? 'step' : 'steps'}
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </section>

        {/* 4. Clear, Editorial Buttons: 2 AM Drill & Ask Before You Leave */}
        <section
          aria-label="Practice and hospital questions"
          className="lg:col-start-1 lg:col-span-7 lg:row-start-2 space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('drill')}
              className="flex min-h-[64px] flex-1 items-center justify-between gap-3 rounded-2xl border border-[#234C45] bg-[#112A26] px-5 py-4 text-left text-[#FAF7F1] shadow-[0_8px_22px_-12px_rgba(17,42,38,0.45)] transition-colors hover:bg-[#193B35] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Moon className="h-5 w-5 shrink-0 text-[#E5B567]" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block font-display text-base font-semibold leading-tight">
                    2 AM Drill
                  </span>
                  <span className="mt-0.5 block text-xs text-[#A5BDB6]">
                    Night-mode practice
                  </span>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#E5B567]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenAskBeforeLeaving}
              className="flex min-h-[64px] flex-1 items-center justify-between gap-3 rounded-2xl border-2 border-[#145C52] bg-[#FFFDF9] px-5 py-4 text-left text-[#142320] shadow-[0_4px_16px_-10px_rgba(17,42,38,0.12)] transition-colors hover:bg-[#E6F1ED] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <ClipboardList className="h-5 w-5 shrink-0 text-[#145C52]" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block font-display text-base font-semibold leading-tight">
                    Ask Before You Leave
                  </span>
                  <span className="mt-0.5 block text-xs text-[#3D524C]">
                    {unresolvedAskCount > 0
                      ? `${unresolvedAskCount} doctor ${unresolvedAskCount === 1 ? 'question' : 'questions'}`
                      : 'Doctor questions'}
                  </span>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-[#145C52]" aria-hidden="true" />
            </button>
          </div>

          {/* 5. Live Family Care Chat Box directly on Home Screen */}
          <div className="rounded-2xl border border-[#E2D9C8] bg-[#FFFDF9] p-4 sm:p-5 space-y-3.5 shadow-[0_1px_2px_rgba(17,42,38,0.03),0_10px_28px_-16px_rgba(17,42,38,0.1)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F1ED] text-[#145C52]">
                  <MessageSquareText className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#142320] leading-tight">
                    Family Care Chat
                  </h2>
                  <p className="text-xs text-[#61756F]">
                    Shift handovers &amp; live family notes
                  </p>
                </div>
                {unreadChatCount > 0 && (
                  <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[#C83E37] px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
                    {unreadChatCount} new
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E6F1ED] px-3 text-xs font-semibold text-[#145C52] hover:bg-[#D5E7E1] transition-colors whitespace-nowrap cursor-pointer"
              >
                Open full chat
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {recentFamilyNotes.length > 0 ? (
              <div className="space-y-2">
                {recentFamilyNotes.map((note) => {
                  const isHandover =
                    note.entryType === 'shift-handover' ||
                    note.category === 'Shift Handover';
                  return (
                    <div
                      key={note.id}
                      className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                        isHandover
                          ? 'border-[#E8D1A7] bg-[#FBF2E1]'
                          : 'border-[#EFEAE0] bg-[#F7F3EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isHandover ? 'text-[#9A6316]' : 'text-[#145C52]'
                          }`}
                        >
                          {isHandover && (
                            <ArrowRightLeft className="h-3 w-3 shrink-0" aria-hidden="true" />
                          )}
                          {note.author} · {note.category}
                        </span>
                        <span className="font-mono text-[11px] text-[#61756F] tabular-nums shrink-0">
                          {note.createdAtMs
                            ? new Date(note.createdAtMs).toLocaleTimeString('en-IN', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })
                            : note.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#142320] line-clamp-2 break-words">
                        {note.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl bg-[#F7F3EC] px-3.5 py-2.5 text-xs sm:text-sm text-[#61756F]">
                No family notes yet. Post a quick update on medicines, meals, or shift handovers below.
              </p>
            )}

            {canQuickPostNote && onQuickAddNote ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    { label: 'Medicine given', text: 'Gave scheduled medicine on time.' },
                    { label: 'Had meal', text: 'Finished meal and drank fluids.' },
                    { label: 'Resting well', text: 'Resting comfortably right now.' },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      disabled={quickSending}
                      onClick={() => setQuickChatText(q.text)}
                      className="min-h-[32px] shrink-0 rounded-lg border border-[#E2D9C8] bg-[#F7F3EC] px-2.5 text-xs font-medium text-[#3D524C] hover:border-[#145C52] hover:text-[#145C52] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      + {q.label}
                    </button>
                  ))}
                </div>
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
                    placeholder="Write a quick note to family..."
                    className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-[#CFC4AE] bg-[#F7F3EC] px-3.5 text-sm text-[#142320] placeholder:text-[#61756F] focus:bg-[#FFFDF9]"
                  />
                  <button
                    type="submit"
                    disabled={quickSending || !quickChatText.trim()}
                    aria-label="Send quick family note"
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#145C52] px-3.5 sm:px-4 text-sm font-semibold text-[#FFFDF9] hover:bg-[#0E473F] disabled:opacity-45 cursor-pointer"
                  >
                    {quickSending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </div>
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
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#145C52] bg-[#FFFDF9] px-4 text-sm font-semibold text-[#145C52] hover:bg-[#E6F1ED] transition-colors cursor-pointer"
              >
                <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                Open Family Care Chat
              </button>
            )}
          </div>

          {!summary.isSample && (
            <div className="pt-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  void Promise.resolve(onLoadSample())
                    .then(() => onNavigate('care-plan'))
                    .catch(() => {});
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-[#61756F] hover:text-[#142320] hover:underline cursor-pointer"
              >
                Load sample summary
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Quiet Sample Notice if viewing demonstration summary */}
      <SampleNotice summary={summary} onUploadClick={() => onNavigate('upload')} />
    </div>
  );
}
