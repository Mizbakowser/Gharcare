import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Clock3,
  Clock4,
  Droplets,
  HelpCircle,
  Moon,
  Plus,
  Repeat,
  ShieldAlert,
  Sun,
  Sunrise,
  Sunset,
  Timer,
} from 'lucide-react';
import type {
  AskBeforeLeavingCategory,
  AskBeforeLeavingItem,
  DischargeSummary,
} from '../types/gharcare';
import { CARE_PLAN_COPY, type AppLanguage } from '../utils/i18n';
import type { DayPlan } from '../utils/carePlanDays';
import type { TranslatedPlan } from '../utils/translatePlan';
import {
  buildMedicationTimeline,
  formatHourLabel,
  type FrequencyPattern,
  type TimelineMedicationRow,
} from '../utils/medicationTimeline';
import {
  AnimatedCheckmark,
  useJustCheckedKeys,
} from './AnimatedCheckmark';

interface MedicationTimelineProps {
  summary: DischargeSummary;
  days: DayPlan[];
  selectedDay: number;
  onSelectDay: (dayNumber: number) => void;
  language: AppLanguage;
  activeTranslation: TranslatedPlan | null;
  checkedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  askBeforeLeavingItems?: AskBeforeLeavingItem[];
  onAddAskBeforeLeaving?: (entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }) => Promise<void> | void;
}

const RULER_HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
const START_ANCHOR_OPTIONS = [6, 7, 8, 9, 10];

function clampPercent(hour: number): number {
  const raw = (hour / 24) * 100;
  return Math.max(4.5, Math.min(95.5, raw));
}

function FrequencyIcon({
  row,
  className = 'h-4 w-4',
}: {
  row: TimelineMedicationRow;
  className?: string;
}) {
  const pattern: FrequencyPattern = row.pattern;
  if (pattern === 'unclear') {
    return <HelpCircle className={`${className} text-[#D14338] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (pattern === 'as-needed') {
    return <ShieldAlert className={`${className} text-[#92400E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (pattern === 'continuous') {
    return <Droplets className={`${className} text-[#0D6E6E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (pattern === 'twice-daily') {
    return <Repeat className={`${className} text-[#0D6E6E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (pattern === 'three-daily') {
    return <Clock3 className={`${className} text-[#0D6E6E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (pattern === 'four-daily') {
    return <Clock4 className={`${className} text-[#0D6E6E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (pattern === 'every-n-hours') {
    return <Timer className={`${className} text-[#0D6E6E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }

  // Once daily — pick time-of-day icon from scheduled hour
  const firstHour = row.doses[0]?.hour ?? 8;
  if (firstHour >= 19 || firstHour < 5) {
    return <Moon className={`${className} text-[#0F2537] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (firstHour >= 12 && firstHour < 17) {
    return <Sun className={`${className} text-[#92400E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  if (firstHour >= 17 && firstHour < 19) {
    return <Sunset className={`${className} text-[#92400E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
  }
  return <Sunrise className={`${className} text-[#0D6E6E] shrink-0`} strokeWidth={1.9} aria-hidden="true" />;
}

export function MedicationTimeline({
  summary,
  days,
  selectedDay,
  onSelectDay,
  language,
  activeTranslation,
  checkedTasks,
  onToggleTask,
  askBeforeLeavingItems = [],
  onAddAskBeforeLeaving,
}: MedicationTimelineProps) {
  const [morningStartHour, setMorningStartHour] = useState<number>(8);
  const [use24Hour, setUse24Hour] = useState<boolean>(false);
  const [filterMode, setFilterMode] = useState<'all' | 'scheduled' | 'prn'>('all');
  const [expandedMedIds, setExpandedMedIds] = useState<Record<string, boolean>>({});
  const [nowHour, setNowHour] = useState<number>(() => {
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  });
  const justCheckedKeys = useJustCheckedKeys(checkedTasks);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      setNowHour(now.getHours() + now.getMinutes() / 60);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const copy = CARE_PLAN_COPY[language];
  const activeDay = days.find((d) => d.dayNumber === selectedDay) ?? days[0];

  const rows = useMemo(
    () => buildMedicationTimeline(summary.medications, selectedDay, morningStartHour),
    [summary.medications, selectedDay, morningStartHour]
  );

  const activeScheduledRows = useMemo(
    () => rows.filter((r) => r.isActiveOnDay && !r.isPrn && !r.isUnclear),
    [rows]
  );
  const activePrnRows = useMemo(
    () => rows.filter((r) => r.isActiveOnDay && r.isPrn),
    [rows]
  );
  const activeUnclearRows = useMemo(
    () => rows.filter((r) => r.isActiveOnDay && r.isUnclear),
    [rows]
  );
  const finishedCourseRows = useMemo(
    () => rows.filter((r) => !r.isActiveOnDay),
    [rows]
  );

  const anyCalculatedTimes = useMemo(
    () => activeScheduledRows.some((r) => r.usesCalculatedTimes),
    [activeScheduledRows]
  );

  const scheduledDoseStats = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const row of activeScheduledRows) {
      for (const dose of row.doses) {
        total += 1;
        if (checkedTasks[dose.checklistKey]) done += 1;
      }
    }
    return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [activeScheduledRows, checkedTasks]);

  const getFrequencyLabel = (row: TimelineMedicationRow): string => {
    switch (row.pattern) {
      case 'once-daily':
        return copy.timelineOnceDaily;
      case 'twice-daily':
        return copy.timelineTwiceDaily;
      case 'three-daily':
        return copy.timelineThreeDaily;
      case 'four-daily':
        return copy.timelineFourDaily;
      case 'every-n-hours':
        return row.intervalHours
          ? copy.timelineIntervalLabel(row.intervalHours)
          : copy.timelineOnceDaily;
      case 'continuous':
        return row.intervalHours
          ? `${copy.timelineSipWindow} · ${row.intervalHours}h`
          : copy.timelineSipWindow;
      case 'as-needed':
        return row.intervalHours
          ? copy.timelineMinSpacingLabel(row.intervalHours)
          : copy.timelineAsNeededFreq;
      case 'unclear':
      default:
        return copy.askDoctorShort;
    }
  };

  const toggleDetails = (medId: string) => {
    setExpandedMedIds((prev) => ({ ...prev, [medId]: !prev[medId] }));
  };

  const isAlreadyInAskList = (medName: string) =>
    askBeforeLeavingItems.some(
      (item) =>
        (!item.summaryId || item.summaryId === summary.id) &&
        item.question.toLowerCase().includes(medName.toLowerCase())
    );

  const showScheduled = filterMode === 'all' || filterMode === 'scheduled';
  const showPrn = filterMode === 'all' || filterMode === 'prn';
  const nowPercent = Math.max(0, Math.min(100, (nowHour / 24) * 100));

  if (summary.medications.length === 0) {
    return (
      <section className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-6">
        <h2 className="font-display text-lg font-semibold text-[#0F2537]">
          {copy.timelineHeading}
        </h2>
        <p className="mt-2 text-sm text-[#5B7083]">{copy.timelineEmpty}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="med-timeline-heading" className="space-y-5">
      {/* Header & Interactive Controls */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2
              id="med-timeline-heading"
              className="font-display text-lg sm:text-xl font-semibold text-[#0F2537]"
            >
              {copy.timelineHeading}
            </h2>
            <p className="mt-1 text-sm text-[#344B5E]">{copy.timelineSub}</p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {/* Filter segmented control */}
            <div
              role="group"
              aria-label="Filter prescriptions"
              className="inline-flex rounded-lg border border-[#DCEAE6] bg-[#EBF5F2] p-1"
            >
              {(
                [
                  { id: 'all', label: copy.timelineFilterAll },
                  { id: 'scheduled', label: copy.timelineFilterScheduled },
                  { id: 'prn', label: copy.timelineFilterPrn },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterMode(opt.id)}
                  aria-pressed={filterMode === opt.id}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === opt.id
                      ? 'bg-[#FFFFFF] text-[#0F2537] shadow-xs'
                      : 'text-[#344B5E] hover:text-[#0F2537]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* 12h / 24h Clock format toggle */}
            <div
              role="group"
              aria-label={copy.timelineClockLabel}
              className="inline-flex rounded-lg border border-[#DCEAE6] bg-[#EBF5F2] p-1"
            >
              <button
                type="button"
                onClick={() => setUse24Hour(false)}
                aria-pressed={!use24Hour}
                className={`min-h-[34px] rounded-md px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  !use24Hour
                    ? 'bg-[#FFFFFF] text-[#0F2537] shadow-xs'
                    : 'text-[#344B5E] hover:text-[#0F2537]'
                }`}
              >
                12h
              </button>
              <button
                type="button"
                onClick={() => setUse24Hour(true)}
                aria-pressed={use24Hour}
                className={`min-h-[34px] rounded-md px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  use24Hour
                    ? 'bg-[#FFFFFF] text-[#0F2537] shadow-xs'
                    : 'text-[#344B5E] hover:text-[#0F2537]'
                }`}
              >
                24h
              </button>
            </div>
          </div>
        </div>

        {/* Day Selector Strip (Synced with Care Plan selectedDay) */}
        <div
          role="tablist"
          aria-label={copy.dayByDayHeading}
          className="no-print flex gap-2 overflow-x-auto pb-1"
        >
          {days.map((day) => {
            const active = day.dayNumber === selectedDay;
            return (
              <button
                key={day.dayNumber}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDay(day.dayNumber)}
                className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-left transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0D6E6E] bg-[#E6F5F3] text-[#0F2537]'
                    : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#344B5E] hover:border-[#94A3B8] hover:text-[#0F2537]'
                }`}
              >
                <span className="text-xs font-bold">{copy.dayLabel(day.dayNumber)}</span>
                <span lang="en" className="font-mono text-xs text-[#5B7083] tabular-nums">
                  {day.dateLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Wake-Time / First Morning Dose Anchor Control */}
        <div className="no-print flex flex-col gap-2.5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#344B5E]">
              <Clock className="h-3.5 w-3.5 text-[#0D6E6E]" strokeWidth={2} aria-hidden="true" />
              {copy.timelineStartLabel}
            </span>
            <div
              role="group"
              aria-label={copy.timelineStartLabel}
              className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#EBF5F2] p-1"
            >
              {START_ANCHOR_OPTIONS.map((hr) => {
                const active = morningStartHour === hr;
                return (
                  <button
                    key={hr}
                    type="button"
                    onClick={() => setMorningStartHour(hr)}
                    aria-pressed={active}
                    className={`min-h-[32px] rounded-md px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0F2537] text-white'
                        : 'text-[#344B5E] hover:text-[#0F2537]'
                    }`}
                  >
                    {formatHourLabel(hr, use24Hour)}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="font-mono text-xs font-semibold text-[#344B5E] tabular-nums">
            {activeDay ? `${copy.dayLabel(activeDay.dayNumber)} · ` : ''}
            {copy.checkedOf(
              scheduledDoseStats.done,
              scheduledDoseStats.total,
              scheduledDoseStats.pct
            )}
          </p>
        </div>
      </div>

      {/* SECTION 1: SCHEDULED 24-HOUR VISUAL TIMELINE */}
      {showScheduled && (
        <div className="overflow-hidden rounded-xl border border-[#DCEAE6] bg-[#FFFFFF]">
          {/* Top Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCEAE6] bg-[#F4FAF8] px-5 py-3">
            <h3 className="font-display text-sm font-semibold text-[#0F2537]">
              {copy.timelineScheduledHeading} ({activeScheduledRows.length})
            </h3>
            <p className="font-mono text-xs text-[#5B7083] tabular-nums">
              {copy.timelineNowLabel}: {formatHourLabel(nowHour, use24Hour)}
            </p>
          </div>

          {activeScheduledRows.length === 0 ? (
            <p className="p-6 text-sm text-[#5B7083]">{copy.noItemsForDay}</p>
          ) : (
            <>
              {/* Desktop 24-Hour Axis Header */}
              <div className="hidden md:grid md:grid-cols-[260px_1fr] border-b border-[#DCEAE6] bg-[#FAFBFA]">
                <div className="flex items-end px-5 py-3 text-xs font-semibold text-[#5B7083]">
                  {copy.medicinesHeading.split('(')[0].trim()}
                </div>

                <div className="relative border-l border-[#DCEAE6] px-4 pt-2.5 pb-2">
                  {/* 4 Time-of-Day Zone Labels */}
                  <div className="grid grid-cols-4 text-[11px] font-medium text-[#5B7083]">
                    <div className="flex items-center gap-1">
                      <Moon className="h-3 w-3 text-[#5B7083]" aria-hidden="true" />
                      <span>{copy.timelineNightZone}</span>
                    </div>
                    <div className="flex items-center gap-1 border-l border-[#EBF5F2] pl-2">
                      <Sunrise className="h-3 w-3 text-[#0D6E6E]" aria-hidden="true" />
                      <span>{copy.timelineMorningZone}</span>
                    </div>
                    <div className="flex items-center gap-1 border-l border-[#EBF5F2] pl-2">
                      <Sun className="h-3 w-3 text-[#92400E]" aria-hidden="true" />
                      <span>{copy.timelineAfternoonZone}</span>
                    </div>
                    <div className="flex items-center gap-1 border-l border-[#EBF5F2] pl-2">
                      <Sunset className="h-3 w-3 text-[#344B5E]" aria-hidden="true" />
                      <span>{copy.timelineEveningZone}</span>
                    </div>
                  </div>

                  {/* Exact 2-Hour Monospace Ruler Ticks */}
                  <div className="relative mt-2.5 h-5">
                    {RULER_HOURS.map((hr) => {
                      const pct = (hr / 24) * 100;
                      const alignClass =
                        hr === 0
                          ? 'translate-x-0'
                          : hr === 24
                            ? '-translate-x-full'
                            : '-translate-x-1/2';
                      return (
                        <span
                          key={hr}
                          style={{ left: `${pct}%` }}
                          className={`absolute top-0 font-mono text-[10.5px] font-medium text-[#5B7083] tabular-nums whitespace-nowrap ${alignClass}`}
                        >
                          {use24Hour
                            ? `${String(hr).padStart(2, '0')}:00`
                            : hr === 0 || hr === 24
                              ? '12a'
                              : hr === 12
                                ? '12p'
                                : hr < 12
                                  ? `${hr}a`
                                  : `${hr - 12}p`}
                        </span>
                      );
                    })}

                    {/* Current-Time Indicator Tag */}
                    <span
                      style={{ left: `${Math.max(4, Math.min(96, nowPercent))}%` }}
                      className="no-print absolute -top-0.5 -translate-x-1/2 rounded bg-[#0F2537] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums whitespace-nowrap"
                    >
                      {copy.timelineNowLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Prescription Rows */}
              <ul className="divide-y divide-[#EBF5F2]">
                {activeScheduledRows.map((row) => {
                  const med = row.medication;
                  const trMed = activeTranslation?.medications[med.id];
                  const expanded = Boolean(expandedMedIds[med.id]);

                  return (
                    <li key={med.id} className="print-break-inside-avoid">
                      {/* Desktop Row */}
                      <div className="hidden md:grid md:grid-cols-[260px_1fr] items-stretch">
                        {/* Left Info Column */}
                        <div className="flex flex-col justify-center gap-1 px-5 py-4">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              lang="en"
                              className="text-sm font-semibold leading-snug text-[#0F2537] break-words"
                            >
                              {med.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => toggleDetails(med.id)}
                              aria-expanded={expanded}
                              aria-label={`${expanded ? copy.timelineDetailsHide : copy.timelineDetailsShow}: ${med.name}`}
                              className="no-print inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#5B7083] hover:bg-[#EBF5F2] hover:text-[#0F2537] transition-colors cursor-pointer"
                            >
                              {expanded ? (
                                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>

                          <p lang="en" className="font-mono text-xs font-medium text-[#0D6E6E] tabular-nums">
                            {med.dose}
                          </p>

                          <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-[#344B5E]">
                            <FrequencyIcon row={row} className="h-3.5 w-3.5" />
                            <span>{getFrequencyLabel(row)}</span>
                          </div>
                        </div>

                        {/* Right 24-Hour Interactive Track */}
                        <div className="relative flex items-center border-l border-[#DCEAE6] px-4 py-4">
                          <div className="relative h-14 w-full">
                            {/* 2-hour vertical hairline gridlines */}
                            {RULER_HOURS.map((hr) => (
                              <span
                                key={hr}
                                aria-hidden="true"
                                style={{ left: `${(hr / 24) * 100}%` }}
                                className={`pointer-events-none absolute inset-y-0 w-px ${
                                  hr % 6 === 0 ? 'bg-[#DCEAE6]' : 'bg-[#F1F3F0]'
                                }`}
                              />
                            ))}

                            {/* Live "Now" hairline */}
                            <span
                              aria-hidden="true"
                              style={{ left: `${nowPercent}%` }}
                              className="no-print pointer-events-none absolute inset-y-0 z-10 w-[1.5px] bg-[#0D6E6E]/45"
                            />

                            {/* Continuous Sip Window Bar (e.g. ORS) */}
                            {row.isContinuous && row.continuousRange && (
                              <div
                                style={{
                                  left: `${(row.continuousRange.startHour / 24) * 100}%`,
                                  width: `${((row.continuousRange.endHour - row.continuousRange.startHour) / 24) * 100}%`,
                                }}
                                className="absolute top-1/2 -translate-y-1/2 h-9 rounded-lg border border-[#B7E1DC] bg-[#E6F5F3]/85 flex items-center justify-center px-2"
                              >
                                <span className="font-mono text-[11px] font-semibold text-[#0D6E6E] tabular-nums whitespace-nowrap">
                                  {formatHourLabel(row.continuousRange.startHour, use24Hour)} –{' '}
                                  {formatHourLabel(row.continuousRange.endHour, use24Hour)}
                                </span>
                              </div>
                            )}

                            {/* Exact Hourly Interval Connector Bridges between consecutive scheduled doses */}
                            {!row.isContinuous &&
                              row.doses.length >= 2 &&
                              row.doses.slice(0, -1).map((dose, idx) => {
                                const nextDose = row.doses[idx + 1];
                                const leftPct = (dose.hour / 24) * 100;
                                const rightPct = (nextDose.hour / 24) * 100;
                                const widthPct = Math.max(0, rightPct - leftPct);
                                const gapHours = Math.round((nextDose.hour - dose.hour) * 10) / 10;

                                return (
                                  <div
                                    key={`${dose.id}-bridge`}
                                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 flex items-center justify-center"
                                  >
                                    <div className="w-full border-t-2 border-dashed border-[#94A3B8]/80" />
                                    <span className="absolute rounded bg-[#FFFFFF] px-1.5 font-mono text-[11px] font-semibold text-[#344B5E] tabular-nums whitespace-nowrap">
                                      {gapHours}h
                                    </span>
                                  </div>
                                );
                              })}

                            {/* Interactive Dose Markers */}
                            {row.doses.map((dose) => {
                              const checked = Boolean(checkedTasks[dose.checklistKey]);
                              const justChecked = Boolean(justCheckedKeys[dose.checklistKey]);
                              const timeLabel = formatHourLabel(dose.hour, use24Hour);
                              const leftPct = clampPercent(dose.hour);

                              return (
                                <button
                                  key={dose.id}
                                  type="button"
                                  onClick={() => onToggleTask(dose.checklistKey)}
                                  aria-pressed={checked}
                                  aria-label={`${med.name}, ${timeLabel}${checked ? `, ${copy.doneLabel}` : ''}`}
                                  style={{ left: `${leftPct}%` }}
                                  className="group absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-offset-2 rounded-lg"
                                >
                                  <span
                                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition-all duration-300 ease-out group-active:scale-95 ${
                                      checked
                                        ? 'border-[#0D6E6E] bg-[#0D6E6E] text-white shadow-[0_3px_10px_-3px_rgba(13,110,110,0.48)]'
                                        : 'border-[#0D6E6E] bg-[#FFFFFF] text-[#0F2537] hover:bg-[#E6F5F3]'
                                    } ${justChecked ? 'dose-marker-pop' : ''}`}
                                  >
                                    {checked ? (
                                      <AnimatedCheckmark
                                        checked
                                        justChecked={justChecked}
                                        shape="inline"
                                      />
                                    ) : (
                                      <span
                                        aria-hidden="true"
                                        className="h-2 w-2 rounded-full border border-[#0D6E6E] transition-transform duration-200 group-hover:scale-110"
                                      />
                                    )}
                                    <span>{timeLabel}</span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Mobile Compact Timeline Row */}
                      <div className="block md:hidden px-4 py-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <p lang="en" className="text-sm font-semibold text-[#0F2537] break-words">
                              {med.name}
                            </p>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#344B5E]">
                              <span lang="en" className="font-mono font-medium text-[#0D6E6E] tabular-nums">
                                {med.dose}
                              </span>
                              <span aria-hidden="true" className="text-[#C2D9D3]">·</span>
                              <span className="inline-flex items-center gap-1 font-medium">
                                <FrequencyIcon row={row} className="h-3.5 w-3.5" />
                                {getFrequencyLabel(row)}
                              </span>
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleDetails(med.id)}
                            aria-expanded={expanded}
                            className="no-print inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-xs font-semibold text-[#344B5E] hover:bg-[#EBF5F2] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {expanded ? copy.timelineDetailsHide : copy.timelineDetailsShow}
                            {expanded ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        {/* Mobile 24h Mini Proportional Track */}
                        <div className="space-y-1">
                          <div className="relative h-6 w-full rounded-md bg-[#F4FAF8] border border-[#DCEAE6]">
                            {[6, 12, 18].map((hr) => (
                              <span
                                key={hr}
                                aria-hidden="true"
                                style={{ left: `${(hr / 24) * 100}%` }}
                                className="absolute inset-y-0 w-px bg-[#DCEAE6]"
                              />
                            ))}
                            <span
                              aria-hidden="true"
                              style={{ left: `${nowPercent}%` }}
                              className="no-print absolute inset-y-0 w-[1.5px] bg-[#0D6E6E]/50"
                            />
                            {row.isContinuous && row.continuousRange && (
                              <span
                                aria-hidden="true"
                                style={{
                                  left: `${(row.continuousRange.startHour / 24) * 100}%`,
                                  width: `${((row.continuousRange.endHour - row.continuousRange.startHour) / 24) * 100}%`,
                                }}
                                className="absolute inset-y-1 rounded bg-[#B7E1DC]/70"
                              />
                            )}
                            {!row.isContinuous && row.doses.length >= 2 && (
                              <span
                                aria-hidden="true"
                                style={{
                                  left: `${(row.doses[0].hour / 24) * 100}%`,
                                  width: `${((row.doses[row.doses.length - 1].hour - row.doses[0].hour) / 24) * 100}%`,
                                }}
                                className="absolute top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[#94A3B8]"
                              />
                            )}
                            {row.doses.map((dose) => {
                              const checked = Boolean(checkedTasks[dose.checklistKey]);
                              const justChecked = Boolean(justCheckedKeys[dose.checklistKey]);
                              return (
                                <span
                                  key={`${dose.id}-dot`}
                                  aria-hidden="true"
                                  style={{ left: `${clampPercent(dose.hour)}%` }}
                                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                                >
                                  <span
                                    className={`block h-3 w-3 rounded-full border-2 transition-all duration-300 ${
                                      checked
                                        ? 'border-[#0D6E6E] bg-[#0D6E6E]'
                                        : 'border-[#0D6E6E] bg-[#FFFFFF]'
                                    } ${justChecked ? 'dose-check-pop' : ''}`}
                                  />
                                </span>
                              );
                            })}
                          </div>
                          <div className="flex justify-between font-mono text-[10px] text-[#5B7083] tabular-nums">
                            <span>{use24Hour ? '00:00' : '12a'}</span>
                            <span>{use24Hour ? '06:00' : '6a'}</span>
                            <span>{use24Hour ? '12:00' : '12p'}</span>
                            <span>{use24Hour ? '18:00' : '6p'}</span>
                            <span>{use24Hour ? '24:00' : '12a'}</span>
                          </div>
                        </div>

                        {/* Mobile Accessible >=44px Dose Toggle Buttons */}
                        <div className="flex flex-wrap gap-2">
                          {row.doses.map((dose) => {
                            const checked = Boolean(checkedTasks[dose.checklistKey]);
                            const justChecked = Boolean(justCheckedKeys[dose.checklistKey]);
                            const timeLabel = formatHourLabel(dose.hour, use24Hour);
                            return (
                              <button
                                key={`${dose.id}-mobile`}
                                type="button"
                                onClick={() => onToggleTask(dose.checklistKey)}
                                aria-pressed={checked}
                                className={`relative overflow-hidden inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 font-mono text-xs font-semibold tabular-nums transition-all duration-300 ease-out active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                                  checked
                                    ? 'border-[#0D6E6E] bg-[#0D6E6E] text-white shadow-[0_3px_10px_-3px_rgba(13,110,110,0.45)]'
                                    : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#0F2537] hover:border-[#0D6E6E]'
                                } ${justChecked ? 'dose-marker-pop' : ''}`}
                              >
                                {checked ? (
                                  <AnimatedCheckmark
                                    checked
                                    justChecked={justChecked}
                                    shape="inline"
                                  />
                                ) : (
                                  <Clock className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                                )}
                                <span>{timeLabel}</span>
                                {checked && (
                                  <span className={justChecked ? 'dose-badge-enter' : ''}>
                                    · {copy.doneLabel}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Expandable Source Line & Instructions Drawer */}
                      {expanded && (
                        <div className="border-t border-[#EBF5F2] bg-[#F4FAF8] px-5 py-3.5 text-xs space-y-2">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <span className="font-semibold text-[#5B7083]">{copy.howToTake}</span>
                              <p
                                lang={trMed?.howToTake ? language : 'en'}
                                className="mt-0.5 text-sm text-[#0F2537]"
                              >
                                {trMed?.howToTake || med.howToTake}
                              </p>
                            </div>
                            <div>
                              <span className="font-semibold text-[#5B7083]">{copy.durationLabel}</span>
                              <p
                                lang={trMed?.duration ? language : 'en'}
                                className="mt-0.5 text-sm text-[#0F2537]"
                              >
                                {trMed?.duration || med.duration}
                              </p>
                            </div>
                          </div>

                          {med.caution && (
                            <p className="rounded-lg border border-[#F3D8A8] bg-[#FEF8EC] px-3 py-2 text-xs text-[#78350F]">
                              <strong className="font-semibold">{copy.importantNote}:</strong>{' '}
                              <span lang={trMed?.caution ? language : 'en'}>
                                {trMed?.caution || med.caution}
                              </span>
                            </p>
                          )}

                          {med.sourceLine && (
                            <p className="text-xs text-[#5B7083]">
                              <strong className="font-semibold text-[#0F2537]">
                                {copy.sourceLineLabel}:
                              </strong>{' '}
                              <span lang="en">&ldquo;{med.sourceLine}&rdquo;</span>
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Frequency Icon Key + Calculated Spacing Footnote */}
              <div className="border-t border-[#DCEAE6] bg-[#FAFBFA] px-5 py-3 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5B7083]">
                  <span className="inline-flex items-center gap-1.5">
                    <Sunrise className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                    <span>{copy.timelineOnceDaily}</span>
                  </span>
                  <span aria-hidden="true" className="text-[#C2D9D3]">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Repeat className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                    <span>{copy.timelineTwiceDaily}</span>
                  </span>
                  <span aria-hidden="true" className="text-[#C2D9D3]">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                    <span>{copy.timelineThreeDaily}</span>
                  </span>
                  <span aria-hidden="true" className="text-[#C2D9D3]">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Droplets className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                    <span>{copy.timelineSipWindow}</span>
                  </span>
                </div>
                {anyCalculatedTimes && (
                  <p className="text-xs text-[#5B7083]">{copy.timelineCalculatedNote}</p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 2: AS-NEEDED (PRN) MINIMUM SAFE SPACING */}
      {showPrn && activePrnRows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#DCEAE6] bg-[#FFFFFF]">
          <div className="border-b border-[#DCEAE6] bg-[#F4FAF8] px-5 py-3">
            <h3 className="font-display text-sm font-semibold text-[#0F2537]">
              {copy.timelinePrnHeading} ({activePrnRows.length})
            </h3>
          </div>

          <ul className="divide-y divide-[#EBF5F2]">
            {activePrnRows.map((row) => {
              const med = row.medication;
              const trMed = activeTranslation?.medications[med.id];
              const prnKey = `d${selectedDay}__${med.id}_as-needed`;
              const checked = Boolean(checkedTasks[prnKey]);
              const spacingPct = row.intervalHours
                ? Math.min(100, Math.max(18, (row.intervalHours / 24) * 100))
                : 0;

              return (
                <li
                  key={med.id}
                  className="print-break-inside-avoid grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-[260px_1fr] md:items-center"
                >
                  <div className="space-y-1">
                    <p lang="en" className="text-sm font-semibold text-[#0F2537]">
                      {med.name}
                    </p>
                    <p lang="en" className="font-mono text-xs font-medium text-[#0D6E6E] tabular-nums">
                      {med.dose}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#92400E]">
                      <FrequencyIcon row={row} className="h-3.5 w-3.5" />
                      <span>{getFrequencyLabel(row)}</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 md:border-l md:border-[#EBF5F2] md:pl-5">
                    {/* Visual Minimum-Spacing Bar */}
                    {row.intervalHours ? (
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#92400E] tabular-nums">
                            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                            {copy.timelineMinSpacingLabel(row.intervalHours)}
                          </span>
                          {row.maxDailyNote && (
                            <span lang="en" className="font-mono text-xs text-[#5B7083] tabular-nums">
                              {row.maxDailyNote}
                            </span>
                          )}
                        </div>
                        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#F1F3F0]">
                          <div
                            style={{ width: `${spacingPct}%` }}
                            className="h-full rounded-full bg-[#D97706]/80"
                          />
                        </div>
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p
                        lang={trMed?.howToTake ? language : 'en'}
                        className="text-sm text-[#344B5E]"
                      >
                        {trMed?.howToTake || med.howToTake}
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleTask(prnKey)}
                        aria-pressed={checked}
                        className={`no-print inline-flex min-h-[38px] self-start sm:self-auto shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-all duration-300 ease-out active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                          checked
                            ? 'border-[#0D6E6E] bg-[#0D6E6E] text-white shadow-[0_3px_10px_-3px_rgba(13,110,110,0.45)]'
                            : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#344B5E] hover:border-[#0F2537]'
                        } ${justCheckedKeys[prnKey] ? 'dose-marker-pop' : ''}`}
                      >
                        {checked && (
                          <AnimatedCheckmark
                            checked
                            justChecked={Boolean(justCheckedKeys[prnKey])}
                            shape="inline"
                          />
                        )}
                        <span>{checked ? copy.doneLabel : copy.asNeeded}</span>
                      </button>
                    </div>

                    {med.sourceLine && (
                      <p className="text-xs text-[#5B7083]">
                        <strong className="font-semibold text-[#0F2537]">
                          {copy.sourceLineLabel}:
                        </strong>{' '}
                        <span lang="en">&ldquo;{med.sourceLine}&rdquo;</span>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* SECTION 3: UNCLEAR TIMING ("Ask your doctor") */}
      {activeUnclearRows.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[#F3D8A8] bg-[#FEF8EC]">
          <div className="border-b border-[#F3D8A8] px-5 py-3">
            <h3 className="font-display text-sm font-semibold text-[#78350F]">
              {copy.timelineUnclearHeading} ({activeUnclearRows.length})
            </h3>
          </div>
          <ul className="divide-y divide-[#F3D8A8]">
            {activeUnclearRows.map((row) => {
              const med = row.medication;
              const alreadyAdded = isAlreadyInAskList(med.name);
              return (
                <li
                  key={med.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <FrequencyIcon row={row} className="h-4 w-4" />
                      <p lang="en" className="text-sm font-semibold text-[#0F2537]">
                        {med.name}
                      </p>
                      <span aria-hidden="true" className="text-[#D97706]">·</span>
                      <span lang="en" className="font-mono text-xs font-medium text-[#78350F]">
                        {med.dose}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#92400E]">
                      {copy.askDoctorShort}
                    </p>
                    {med.sourceLine && (
                      <p className="text-xs text-[#78350F]">
                        {copy.sourceLineLabel}: <span lang="en">&ldquo;{med.sourceLine}&rdquo;</span>
                      </p>
                    )}
                  </div>

                  {onAddAskBeforeLeaving && (
                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() =>
                        void onAddAskBeforeLeaving({
                          summaryId: summary.id,
                          category: 'unclear-medicine',
                          question: `What are the exact hours and dose for ${med.name}?`,
                          sourceLine: med.sourceLine || `${med.name} ${med.dose} ${med.timingLabel}`,
                        })
                      }
                      className={`no-print inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        alreadyAdded
                          ? 'border-[#D1D5DB] bg-[#FFFFFF]/70 text-[#5B7083] cursor-default'
                          : 'border-[#92400E] bg-[#FFFFFF] text-[#78350F] hover:bg-[#78350F] hover:text-white cursor-pointer'
                      }`}
                    >
                      {alreadyAdded ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {alreadyAdded ? copy.timelineAddedToAskLabel : copy.timelineAddToAskBtn}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* SECTION 4: FINISHED SHORT COURSES FOR SELECTED DAY */}
      {finishedCourseRows.length > 0 && (
        <div className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] px-5 py-4 space-y-2">
          <h3 className="text-xs font-semibold text-[#5B7083]">
            {copy.timelineCompletedCourseHeading}
          </h3>
          <ul className="space-y-1.5">
            {finishedCourseRows.map((row) => (
              <li
                key={row.medication.id}
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B7083]"
              >
                <span lang="en" className="font-semibold text-[#344B5E]">
                  {row.medication.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {row.explicitDays
                    ? copy.timelineCourseEndedNote(row.explicitDays)
                    : row.medication.duration}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
