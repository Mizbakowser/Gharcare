import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Flag,
  Loader2,
  Moon,
  PhoneCall,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  type AskBeforeLeavingCategory,
  type AskBeforeLeavingItem,
  type DischargeSummary,
  type EmergencyContact,
  type PageId,
  type TimeSlot,
} from '../types/gharcare';
import { SampleNotice } from '../components/SampleNotice';
import { ReadAloudButton } from '../components/ReadAloudButton';
import { ErrorState } from '../components/StatePanels';
import { AskBeforeLeavingPanel } from '../components/AskBeforeLeavingPanel';
import { MedicationTimeline } from '../components/MedicationTimeline';
import {
  countLowSupplyMedications,
  MedicationRefillTracker,
  type MedicationSupplyPatch,
} from '../components/MedicationRefillTracker';
import {
  AnimatedCheckmark,
  useJustCheckedKeys,
} from '../components/AnimatedCheckmark';
import {
  CARE_PLAN_COPY,
  LANGUAGE_OPTIONS,
  type AppLanguage,
} from '../utils/i18n';
import { buildDayByDayPlan, type DayPlanItem } from '../utils/carePlanDays';
import {
  getCachedTranslation,
  translateCarePlan,
  type TranslatedPlan,
} from '../utils/translatePlan';

type CarePlanSectionTab = 'schedule' | 'timeline' | 'medicines' | 'warnings' | 'followups';

interface CarePlanPageProps {
  summary: DischargeSummary;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  checkedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onResetDayTasks: (dayKeys: string[]) => void;
  onResetTasks: () => void;
  doctorQuestions: string[];
  onAddDoctorQuestion: (q: string) => void;
  onRemoveDoctorQuestion: (index: number) => void;
  askBeforeLeavingItems?: AskBeforeLeavingItem[];
  onAddAskBeforeLeaving?: (entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }) => Promise<void> | void;
  onClarifyAskBeforeLeaving?: (
    itemId: string,
    clarifiedNote: string
  ) => Promise<void> | void;
  onNavigate: (page: PageId) => void;
  onOpenReportProblem?: () => void;
  contacts?: EmergencyContact[];
  onAddContact?: (entry: Omit<EmergencyContact, 'id' | 'createdBy'>) => Promise<void> | void;
  onUpdateMedicationSupply?: (
    medicationId: string,
    patch: MedicationSupplyPatch
  ) => Promise<void> | void;
  onPostRefillToChat?: (message: string) => Promise<void> | void;
}

export function CarePlanPage({
  summary,
  language,
  onChangeLanguage: _onChangeLanguage,
  checkedTasks,
  onToggleTask,
  onResetDayTasks,
  onResetTasks,
  doctorQuestions,
  onAddDoctorQuestion,
  onRemoveDoctorQuestion,
  askBeforeLeavingItems = [],
  onAddAskBeforeLeaving,
  onClarifyAskBeforeLeaving,
  onNavigate,
  onOpenReportProblem,
  contacts = [],
  onAddContact,
  onUpdateMedicationSupply,
  onPostRefillToChat,
}: CarePlanPageProps) {
  const [activeTab, setActiveTab] = useState<CarePlanSectionTab>('schedule');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [slotFilter, setSlotFilter] = useState<'all' | TimeSlot>('all');
  const [newQuestion, setNewQuestion] = useState('');

  const [translations, setTranslations] = useState<Partial<Record<'te' | 'hi', TranslatedPlan>>>({});
  const [failedLangs, setFailedLangs] = useState<Partial<Record<'te' | 'hi', string>>>({});
  const [translating, setTranslating] = useState(false);
  const justCheckedKeys = useJustCheckedKeys(checkedTasks);

  const copy = CARE_PLAN_COPY[language];
  const activeLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.id === language) ?? LANGUAGE_OPTIONS[0];

  const summaryAskItems = useMemo(
    () => askBeforeLeavingItems.filter((item) => !item.summaryId || item.summaryId === summary.id),
    [askBeforeLeavingItems, summary.id]
  );
  const unresolvedAskCount = useMemo(
    () => summaryAskItems.filter((item) => item.status === 'unresolved').length,
    [summaryAskItems]
  );
  const lowSupplyCount = useMemo(
    () => countLowSupplyMedications(summary.medications),
    [summary.medications]
  );

  const syncCachedTranslation = useMemo(
    () => (language === 'en' ? null : getCachedTranslation(summary, language)),
    [summary, language]
  );

  const activeSummaryIdRef = useRef(summary.id);
  activeSummaryIdRef.current = summary.id;

  const loadTranslation = useCallback(
    async (target: 'te' | 'hi', forceRetry = false) => {
      const requestSummaryId = summary.id;
      const cached = getCachedTranslation(summary, target);
      if (cached) {
        if (activeSummaryIdRef.current !== requestSummaryId) return;
        setTranslations((prev) => ({ ...prev, [target]: cached }));
        setFailedLangs((prev) => {
          const next = { ...prev };
          delete next[target];
          return next;
        });
        return;
      }

      if (!forceRetry && failedLangs[target]) {
        return;
      }

      setTranslating(true);
      setFailedLangs((prev) => {
        const next = { ...prev };
        delete next[target];
        return next;
      });
      try {
        const result = await translateCarePlan(summary, target);
        if (activeSummaryIdRef.current !== requestSummaryId) return;
        setTranslations((prev) => ({ ...prev, [target]: result }));
      } catch (err) {
        if (activeSummaryIdRef.current !== requestSummaryId) return;
        const msg =
          err instanceof Error ? err.message : CARE_PLAN_COPY[target].translationError;
        setFailedLangs((prev) => ({ ...prev, [target]: msg }));
      } finally {
        if (activeSummaryIdRef.current === requestSummaryId) {
          setTranslating(false);
        }
      }
    },
    [summary, failedLangs]
  );

  useEffect(() => {
    setTranslations({});
    setFailedLangs({});
    setTranslating(false);
  }, [summary.id]);

  useEffect(() => {
    if (language === 'en') return;
    if (syncCachedTranslation || translations[language] || failedLangs[language] || translating) {
      return;
    }
    void loadTranslation(language);
  }, [language, syncCachedTranslation, translations, failedLangs, translating, loadTranslation]);

  const activeTranslation: TranslatedPlan | null =
    language === 'en' ? null : (syncCachedTranslation ?? translations[language] ?? null);
  const translationError = language === 'en' ? null : (failedLangs[language] ?? null);

  const slotLabels: Record<TimeSlot, string> = useMemo(
    () => ({
      morning: copy.morning,
      afternoon: copy.afternoon,
      evening: copy.evening,
      'as-needed': copy.asNeeded,
    }),
    [copy.morning, copy.afternoon, copy.evening, copy.asNeeded]
  );

  const slotFilters: Array<{ id: 'all' | TimeSlot; label: string }> = useMemo(
    () => [
      { id: 'all', label: copy.allDay },
      { id: 'morning', label: copy.morning },
      { id: 'afternoon', label: copy.afternoon },
      { id: 'evening', label: copy.evening },
      { id: 'as-needed', label: copy.asNeeded },
    ],
    [copy.allDay, copy.morning, copy.afternoon, copy.evening, copy.asNeeded]
  );

  const medById = useMemo(() => {
    const map = new Map<string, DischargeSummary['medications'][number]>();
    for (const m of summary.medications) map.set(m.id, m);
    return map;
  }, [summary.medications]);

  const getItemDisplayText = useCallback(
    (item: DayPlanItem): { title: string; detail: string; titleLang: 'en' | AppLanguage; detailLang: AppLanguage } => {
      if (!activeTranslation) {
        return {
          title: item.title,
          detail: item.detail,
          titleLang: 'en',
          detailLang: 'en',
        };
      }

      if (item.kind === 'medicine') {
        const med = medById.get(item.baseId);
        const trMed = activeTranslation.medications[item.baseId];
        const exactDose = med?.dose ?? '';
        const timing = trMed?.timingLabel || med?.timingLabel || item.detail;
        const howTo = trMed?.howToTake || '';
        const detail = [exactDose, timing, howTo].filter(Boolean).join(' · ');
        return {
          title: item.title,
          detail: detail || item.detail,
          titleLang: 'en',
          detailLang: language,
        };
      }

      if (item.kind === 'task') {
        const trTask = activeTranslation.dailyTasks[item.baseId];
        return {
          title: trTask?.title || item.title,
          detail: trTask?.detail || item.detail,
          titleLang: trTask?.title ? language : 'en',
          detailLang: trTask?.detail ? language : 'en',
        };
      }

      const trRes = activeTranslation.restrictions[item.baseId];
      return {
        title: trRes?.instruction || item.title,
        detail: item.sourceLine || item.detail,
        titleLang: trRes?.instruction ? language : 'en',
        detailLang: 'en',
      };
    },
    [activeTranslation, language, medById]
  );

  const days = useMemo(() => buildDayByDayPlan(summary, 7), [summary]);
  const activeDay = days.find((d) => d.dayNumber === selectedDay) ?? days[0];

  const visibleDayItems = useMemo(() => {
    if (!activeDay) return [];
    if (slotFilter === 'all') return activeDay.items;
    return activeDay.items.filter((item) => item.slot === slotFilter);
  }, [activeDay, slotFilter]);

  const activeDayCompleted = activeDay
    ? activeDay.items.filter((item) => checkedTasks[item.key]).length
    : 0;
  const activeDayTotal = activeDay ? activeDay.items.length : 0;
  const activeDayPct =
    activeDayTotal > 0 ? Math.round((activeDayCompleted / activeDayTotal) * 100) : 0;

  const allDaysTotal = days.reduce((acc, d) => acc + d.items.length, 0);
  const allDaysCompleted = days.reduce(
    (acc, d) => acc + d.items.filter((item) => checkedTasks[item.key]).length,
    0
  );
  const allDaysPct =
    allDaysTotal > 0 ? Math.round((allDaysCompleted / allDaysTotal) * 100) : 0;

  const callDoctorSigns = summary.warningSigns.filter(
    (w) => w.level === 'call-doctor'
  );
  const emergencySigns = summary.warningSigns.filter(
    (w) => w.level === 'emergency'
  );
  const askDoctorSigns = summary.warningSigns.filter(
    (w) => w.level === 'Ask your doctor'
  );

  const readAloudText = useMemo(() => {
    const formatDaySpeech = (dayNumber: number, dateLabel: string, items: DayPlanItem[]) => {
      if (items.length === 0) {
        return `${copy.dayLabel(dayNumber)}, ${dateLabel}. ${copy.noItemsForDay}`;
      }
      const lines = items.map((item) => {
        const display = getItemDisplayText(item);
        const detailToSpeak = item.kind === 'restriction' ? '' : `. ${display.detail}`;
        return `${slotLabels[item.slot]}: ${display.title}${detailToSpeak}.`;
      });
      return `${copy.dayLabel(dayNumber)}. ${lines.join(' ')}`;
    };

    const overviewText = activeTranslation?.plainOverview || summary.plainOverview;

    if (viewMode === 'all') {
      return `${copy.dayByDayHeading}. ${overviewText} ${days
        .map((d) => formatDaySpeech(d.dayNumber, d.dateLabel, d.items))
        .join(' ')}`;
    }

    if (!activeDay) return `${copy.carePlanTitle}. ${overviewText}`;
    return `${copy.carePlanTitle}. ${overviewText} ${formatDaySpeech(
      activeDay.dayNumber,
      activeDay.dateLabel,
      activeDay.items
    )}`;
  }, [
    activeDay,
    activeTranslation,
    copy,
    days,
    getItemDisplayText,
    slotLabels,
    summary.plainOverview,
    viewMode,
  ]);

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onAddDoctorQuestion(trimmed);
    setNewQuestion('');
  };

  const sectionTabs: Array<{ id: CarePlanSectionTab; label: string }> = [
    {
      id: 'schedule',
      label: `${copy.dayByDayHeading.split(' ')[0]} (${activeDayCompleted}/${activeDayTotal})`,
    },
    {
      id: 'timeline',
      label: copy.timelineTab,
    },
    {
      id: 'medicines',
      label: `${copy.medicinesHeading.split('(')[0].trim()} (${summary.medications.length})`,
    },
    {
      id: 'warnings',
      label: copy.whenToGetHelpHeading,
    },
    {
      id: 'followups',
      label:
        unresolvedAskCount > 0
          ? `${copy.followUpHeading} (${unresolvedAskCount})`
          : copy.followUpHeading,
    },
  ];

  const renderChecklistRow = (item: DayPlanItem) => {
    const checked = Boolean(checkedTasks[item.key]);
    const justChecked = Boolean(justCheckedKeys[item.key]);
    const display = getItemDisplayText(item);
    const kindLabel =
      item.kind === 'medicine'
        ? copy.medicinesHeading.split('(')[0].trim()
        : item.kind === 'restriction'
          ? copy.restrictionsHeading.split(',')[0].trim()
          : '';

    return (
      <li key={item.key} className="print-break-inside-avoid">
        <button
          type="button"
          onClick={() => onToggleTask(item.key)}
          aria-pressed={checked}
          className={`group relative overflow-hidden flex min-h-[64px] w-full items-start gap-3.5 px-5 py-3.5 text-left transition-all duration-300 ease-out active:scale-[0.992] cursor-pointer ${
            checked ? 'bg-[#EAF2FC]/75' : 'hover:bg-[#F5F7FB]'
          }`}
        >
          {justChecked && (
            <span
              aria-hidden="true"
              className="dose-row-sweep pointer-events-none absolute inset-0"
            />
          )}
          <AnimatedCheckmark
            checked={checked}
            justChecked={justChecked}
            shape="rounded"
            className="mt-0.5"
          />
          <div className="relative z-10 min-w-0 flex-1">
            <p
              lang={display.titleLang}
              className={`text-[0.98rem] font-semibold leading-snug transition-colors duration-300 ${
                checked
                  ? 'text-[#1652A8] line-through decoration-[#1652A8]/55'
                  : 'text-[#0F172A]'
              }`}
            >
              {display.title}
            </p>
            <p
              lang={display.detailLang}
              className={`mt-0.5 text-sm leading-snug transition-opacity duration-300 ${
                checked ? 'text-[#334155]/80' : 'text-[#334155]'
              }`}
            >
              {display.detail}
            </p>
            <p className="mt-1 text-xs font-medium text-[#64748B]">
              {slotLabels[item.slot]}
              {kindLabel ? ` · ${kindLabel}` : ''}
              {checked ? (
                <span
                  className={`font-semibold text-[#1652A8] ${
                    justChecked ? 'inline-block dose-badge-enter' : ''
                  }`}
                >
                  {` · ${copy.doneLabel}`}
                </span>
              ) : (
                ''
              )}
            </p>
            {item.sourceLine && item.kind !== 'restriction' && (
              <p lang="en" className="mt-1 text-xs text-[#64748B]">
                <strong className="font-semibold text-[#0F172A]">
                  {copy.sourceLineLabel}:
                </strong>{' '}
                &ldquo;{item.sourceLine}&rdquo;
              </p>
            )}
          </div>
        </button>
      </li>
    );
  };

  return (
    <div lang={language} className="space-y-8">
      {/* 1. Clean Structured Page Header */}
      <header className="border-b border-[#E2E8F0] pb-6 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 max-w-2xl">
            <p className="text-xs font-medium text-[#64748B]">
              {summary.dischargeDate} · {summary.hospitalName}
            </p>
            <h1 className="mt-1.5 font-display text-balance text-[clamp(1.6rem,4vw,2.15rem)] font-semibold leading-tight tracking-tight text-[#0F172A] break-words">
              {copy.carePlanTitle}: <span lang="en">{summary.patientName}</span>
            </h1>
            <p lang="en" className="mt-1.5 text-sm sm:text-base text-[#334155] break-words">
              {summary.reasonForStay}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <ReadAloudButton
              text={readAloudText}
              lang={language}
              label={viewMode === 'single' ? copy.readAloudDay : copy.readAloudPlan}
              stopLabel={copy.stopReading}
              loadingLabel={copy.preparingAudio}
              noVoiceMessage={copy.noVoiceAvailable(activeLangOption.englishName)}
              unsupportedMessage={copy.speechUnsupported}
              audioErrorMessage={copy.audioError}
            />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              {copy.printBtn}
            </button>
            {onOpenReportProblem && (
              <button
                type="button"
                onClick={onOpenReportProblem}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1652A8] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flag className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                {copy.reportProblemBtn}
              </button>
            )}
          </div>
        </div>

        {/* Exact-values safety note for Care Plan translation */}
        <p className="no-print text-xs font-medium text-[#64748B]">
          {language === 'en' ? copy.exactValuesNote : copy.translatedNotice}
        </p>

        {language !== 'en' && translating && (
          <p
            role="status"
            className="no-print flex items-center gap-2 rounded-lg bg-[#EAF2FC] px-3.5 py-2 text-sm font-semibold text-[#1652A8]"
          >
            <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{copy.translatingInstructions}</span>
          </p>
        )}

        {language !== 'en' && !translating && translationError && (
          <div className="no-print">
            <ErrorState
              message={translationError}
              onRetry={() => void loadTranslation(language, true)}
              retryLabel={copy.retryTranslation}
              compact
            />
          </div>
        )}
      </header>

      <SampleNotice summary={summary} onUploadClick={() => onNavigate('upload')} />

      {/* 2. Clean 4-Tab Workspace Navigation */}
      <div
        role="tablist"
        aria-label="Care plan sections"
        className="no-print flex gap-1 overflow-x-auto border-b border-[#E2E8F0]"
      >
        {sectionTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#1652A8] text-[#0F172A]'
                  : 'border-transparent text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCHEDULE (Overview + 7-Day Checklist + Next Practice Step) */}
      <div className={activeTab === 'schedule' ? 'space-y-6' : 'hidden print-show space-y-6'}>
        {/* Plain-Language Overview */}
        <section className="print-break-inside-avoid print-border rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            {copy.overviewHeading}
          </h2>
          <p
            lang={activeTranslation ? language : 'en'}
            className="mt-2.5 max-w-3xl text-base leading-relaxed text-[#334155]"
          >
            {activeTranslation?.plainOverview || summary.plainOverview}
          </p>

          {(summary.fileName || summary.imagePreviewDataUrl) && (
            <div className="mt-4 border-t border-[#EDF2F8] pt-3.5">
              {summary.fileName && (
                <p className="font-mono text-xs text-[#64748B]">
                  {copy.attachedFile}:{' '}
                  <span lang="en" className="font-semibold text-[#0F172A]">
                    {summary.fileName}
                  </span>
                  {summary.fileSizeBytes
                    ? ` · ${
                        summary.fileSizeBytes / 1024 / 1024 >= 1
                          ? `${(summary.fileSizeBytes / 1024 / 1024).toFixed(2)} MB`
                          : `${(summary.fileSizeBytes / 1024).toFixed(1)} KB`
                      }`
                    : ''}
                </p>
              )}
              {summary.imagePreviewDataUrl && (
                <img
                  src={summary.imagePreviewDataUrl}
                  alt={`Uploaded discharge summary: ${summary.fileName || 'image'}`}
                  className="mt-3 max-h-64 rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] object-contain"
                />
              )}
            </div>
          )}
        </section>

        {/* Subtle Low-Supply Refill Cue when any medicine is running low */}
        {lowSupplyCount > 0 && (
          <div className="no-print flex flex-col gap-3 rounded-xl border border-[#F3D8A8] bg-[#FEF7E8] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-[#78350F]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
              <p>
                <strong className="font-semibold">
                  {lowSupplyCount} {lowSupplyCount === 1 ? 'medicine is' : 'medicines are'} running low.
                </strong>{' '}
                Review remaining supply and quick-order refills in the Medicines tab.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('medicines')}
              className="inline-flex min-h-[38px] self-start sm:self-auto items-center gap-1.5 rounded-lg bg-[#1652A8] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#103F85] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Refill Tracker
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Day-by-Day Interactive Checklist */}
        <section aria-labelledby="day-by-day-heading" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="day-by-day-heading"
                className="font-display text-lg sm:text-xl font-semibold text-[#0F172A]"
              >
                {copy.dayByDayHeading}
              </h2>
              <p className="mt-0.5 text-sm text-[#334155]">{copy.dayByDaySub}</p>
            </div>

            <div
              role="group"
              aria-label="Care plan view mode"
              className="no-print grid w-full grid-cols-2 rounded-lg border border-[#E2E8F0] bg-[#EDF2F8] p-1 sm:inline-flex sm:w-auto"
            >
              <button
                type="button"
                onClick={() => setViewMode('single')}
                aria-pressed={viewMode === 'single'}
                className={`min-h-[38px] rounded-md px-3 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'single'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {copy.showSingleDay}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                aria-pressed={viewMode === 'all'}
                className={`min-h-[38px] rounded-md px-3 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'all'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-xs'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {copy.showAllDays}
              </button>
            </div>
          </div>

          {viewMode === 'single' && (
            <div
              role="tablist"
              aria-label={copy.dayByDayHeading}
              className="no-print flex gap-2 overflow-x-auto pb-1"
            >
              {days.map((day) => {
                const active = day.dayNumber === activeDay?.dayNumber;
                const done = day.items.filter((item) => checkedTasks[item.key]).length;
                const total = day.items.length;
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDay(day.dayNumber)}
                    className={`flex min-h-[64px] min-w-[100px] shrink-0 flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1652A8] bg-[#EAF2FC] text-[#0F172A]'
                        : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#94A3B8]'
                    }`}
                  >
                    <span className="text-sm font-bold whitespace-nowrap">
                      {copy.dayLabel(day.dayNumber)}
                    </span>
                    <span lang="en" className="text-xs text-[#64748B] whitespace-nowrap">
                      {day.dateLabel}
                    </span>
                    <span className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#1652A8] whitespace-nowrap">
                      {done}/{total}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'single' && activeDay ? (
            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]">
              <div className="border-b border-[#E2E8F0] bg-[#F5F7FB] p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      {copy.dayLabel(activeDay.dayNumber)} ·{' '}
                      <span lang="en" className="font-semibold text-[#334155]">
                        {activeDay.dateLabel}
                      </span>
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-[#334155] tabular-nums">
                      {copy.checkedOf(activeDayCompleted, activeDayTotal, activeDayPct)}
                    </p>
                  </div>

                  <div className="no-print flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onResetDayTasks(activeDay.items.map((item) => item.key))
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.resetDayChecks}
                    </button>
                    <button
                      type="button"
                      onClick={onResetTasks}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#64748B] hover:border-[#0F172A] hover:text-[#0F172A] whitespace-nowrap cursor-pointer"
                    >
                      {copy.resetAllChecks}
                    </button>
                  </div>
                </div>

                <div
                  className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                  role="progressbar"
                  aria-valuenow={activeDayPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={copy.dayLabel(activeDay.dayNumber)}
                >
                  <div
                    className="h-full rounded-full bg-[#1652A8] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ width: `${activeDayPct}%` }}
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filter checklist by time of day"
                  className="no-print mt-3.5 flex flex-wrap gap-1.5"
                >
                  {slotFilters.map((tab) => {
                    const active = slotFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSlotFilter(tab.id)}
                        aria-pressed={active}
                        className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#0F172A] text-white'
                            : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#334155] hover:border-[#0F172A]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ul className="divide-y divide-[#EDF2F8]">
                {visibleDayItems.length === 0 ? (
                  <li className="p-5 text-sm text-[#64748B]">
                    {copy.noItemsForDay}
                  </li>
                ) : (
                  visibleDayItems.map(renderChecklistRow)
                )}
              </ul>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    {copy.showAllDays}:{' '}
                    {copy.checkedOf(allDaysCompleted, allDaysTotal, allDaysPct)}
                  </p>
                  <button
                    type="button"
                    onClick={onResetTasks}
                    className="no-print inline-flex min-h-[38px] self-start sm:self-auto items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#334155] hover:border-[#0F172A] hover:text-[#0F172A] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.resetAllChecks}
                  </button>
                </div>
                <div
                  className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                  role="progressbar"
                  aria-valuenow={allDaysPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={copy.showAllDays}
                >
                  <div
                    className="h-full rounded-full bg-[#1652A8] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ width: `${allDaysPct}%` }}
                  />
                </div>
              </div>

              {days.map((day) => {
                const done = day.items.filter((item) => checkedTasks[item.key]).length;
                const total = day.items.length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <div
                    key={day.dayNumber}
                    className="print-break-inside-avoid overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]"
                  >
                    <div className="flex flex-col gap-2 border-b border-[#E2E8F0] bg-[#F5F7FB] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#0F172A]">
                          {copy.dayLabel(day.dayNumber)} ·{' '}
                          <span lang="en" className="font-semibold text-[#334155]">
                            {day.dateLabel}
                          </span>
                        </h3>
                        <p className="font-mono text-xs text-[#64748B] tabular-nums">
                          {copy.checkedOf(done, total, pct)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onResetDayTasks(day.items.map((item) => item.key))
                        }
                        className="no-print inline-flex min-h-[36px] self-start sm:self-auto items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#334155] hover:border-[#0F172A] whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {copy.resetDayChecks}
                      </button>
                    </div>
                    <ul className="divide-y divide-[#EDF2F8]">
                      {day.items.length === 0 ? (
                        <li className="p-5 text-sm text-[#64748B]">
                          {copy.noItemsForDay}
                        </li>
                      ) : (
                        day.items.map(renderChecklistRow)
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Clean Practice & Food Guide Next-Step Bar */}
        <div className="no-print flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Practice night-time steps or review your confirmed Food Guide
            </h3>
            <p className="mt-0.5 text-sm text-[#334155]">
              Run the 2 AM Drill one situation at a time, or check confirmed eat and avoid instructions.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('drill')}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap transition-colors cursor-pointer"
            >
              <Moon className="h-4 w-4 shrink-0 text-[#2DD4BF]" strokeWidth={2} aria-hidden="true" />
              {copy.startDrillBtn}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('food-guide')}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#1652A8] px-5 text-sm font-semibold text-white hover:bg-[#103F85] whitespace-nowrap transition-colors cursor-pointer"
            >
              Food Guide
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* TAB 2: 24-HOUR MEDICATION TIMELINE */}
      <div className={activeTab === 'timeline' ? 'space-y-6' : 'hidden print-show space-y-6'}>
        <MedicationTimeline
          summary={summary}
          days={days}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          language={language}
          activeTranslation={activeTranslation}
          checkedTasks={checkedTasks}
          onToggleTask={onToggleTask}
          askBeforeLeavingItems={summaryAskItems}
          onAddAskBeforeLeaving={onAddAskBeforeLeaving}
        />
      </div>

      {/* TAB 3: MEDICINES & GLOSSARY */}
      <div className={activeTab === 'medicines' ? 'space-y-6' : 'hidden print-show space-y-6'}>
        <section aria-labelledby="meds-heading" className="print-break-inside-avoid space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="meds-heading" className="font-display text-lg sm:text-xl font-semibold text-[#0F172A]">
                {copy.medicinesHeading}
              </h2>
              <p className="mt-1 text-sm text-[#334155]">{copy.medicinesNote}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className="no-print inline-flex min-h-[40px] self-start sm:self-auto items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F172A] hover:border-[#1652A8] hover:text-[#1652A8] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {copy.timelineHeading}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]">
            {summary.medications.length === 0 ? (
              <p className="p-6 text-sm text-[#64748B]">{copy.noItemsForDay}</p>
            ) : (
              summary.medications.map((med) => {
                const trMed = activeTranslation?.medications[med.id];
                return (
                  <article
                    key={med.id}
                    className="grid grid-cols-1 gap-5 p-5 sm:p-6 md:grid-cols-3"
                  >
                    <div className="md:col-span-1 space-y-1">
                      <h3 lang="en" className="font-display text-base font-semibold text-[#0F172A]">
                        {med.name}
                      </h3>
                      <p lang="en" className="font-mono text-sm font-medium text-[#1652A8]">
                        {med.dose}
                      </p>
                      <p
                        lang={trMed?.timingLabel ? language : 'en'}
                        className="text-sm text-[#334155]"
                      >
                        {trMed?.timingLabel || med.timingLabel}
                      </p>
                    </div>

                    <div className="md:col-span-2 space-y-3 md:border-l md:border-[#EDF2F8] md:pl-6">
                      <p
                        lang={trMed?.plainPurpose ? language : 'en'}
                        className="text-sm font-medium text-[#0F172A]"
                      >
                        {trMed?.plainPurpose || med.plainPurpose}
                      </p>

                      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-xs font-medium text-[#64748B]">
                            {copy.howToTake}
                          </dt>
                          <dd
                            lang={trMed?.howToTake ? language : 'en'}
                            className="mt-0.5 leading-relaxed text-[#0F172A]"
                          >
                            {trMed?.howToTake || med.howToTake}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-[#64748B]">
                            {copy.durationLabel}
                          </dt>
                          <dd
                            lang={trMed?.duration ? language : 'en'}
                            className="mt-0.5 leading-relaxed text-[#0F172A]"
                          >
                            {trMed?.duration || med.duration}
                          </dd>
                        </div>
                      </dl>

                      {med.caution && (
                        <p className="rounded-lg border border-[#F3D8A8] bg-[#FEF7E8] px-3.5 py-2 text-sm text-[#78350F]">
                          <strong className="font-bold">{copy.importantNote}:</strong>{' '}
                          <span lang={trMed?.caution ? language : 'en'}>
                            {trMed?.caution || med.caution}
                          </span>
                        </p>
                      )}

                      {med.sourceLine && (
                        <p className="text-xs text-[#64748B]">
                          <strong className="font-semibold text-[#0F172A]">
                            {copy.sourceLineLabel}:
                          </strong>{' '}
                          <span lang="en">&ldquo;{med.sourceLine}&rdquo;</span>
                        </p>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {onUpdateMedicationSupply && (
          <MedicationRefillTracker
            headingId="care-plan-refill-tracker-heading"
            patientName={summary.patientName}
            medications={summary.medications}
            contacts={contacts}
            onUpdateSupply={onUpdateMedicationSupply}
            onAddContact={onAddContact}
            onPostRefillToChat={onPostRefillToChat}
          />
        )}

        {summary.glossary.length > 0 && (
          <section aria-labelledby="glossary-heading" className="print-break-inside-avoid space-y-3">
            <h2 id="glossary-heading" className="font-display text-lg font-semibold text-[#0F172A]">
              {copy.glossaryHeading}
            </h2>
            <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FFFFFF]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2E8F0] bg-[#F5F7FB] text-xs font-medium text-[#64748B]">
                    <tr>
                      <th className="px-5 py-3">{copy.termCol}</th>
                      <th className="px-5 py-3">{copy.meaningCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF2F8]">
                    {summary.glossary.map((entry, idx) => (
                      <tr key={`${entry.term}-${idx}`}>
                        <td
                          lang="en"
                          className="px-5 py-3 align-top font-mono text-sm font-semibold text-[#1652A8] whitespace-nowrap"
                        >
                          {entry.term}
                        </td>
                        <td lang="en" className="px-5 py-3 text-[#0F172A]">
                          <p>{entry.plainMeaning}</p>
                          {entry.exampleInNote && (
                            <p className="mt-0.5 text-xs text-[#64748B]">
                              {copy.sourceLineLabel}: &ldquo;{entry.exampleInNote}&rdquo;
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* TAB 3: WARNINGS & DAILY RESTRICTIONS */}
      <div className={activeTab === 'warnings' ? 'space-y-6' : 'hidden print-show space-y-6'}>
        <section aria-labelledby="warning-heading" className="print-break-inside-avoid space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="warning-heading" className="font-display text-lg sm:text-xl font-semibold text-[#0F172A]">
                {copy.whenToGetHelpHeading}
              </h2>
              <p className="mt-1 text-sm text-[#334155]">{copy.whenToGetHelpSub}</p>
            </div>
            {onOpenReportProblem && (
              <button
                type="button"
                onClick={onOpenReportProblem}
                className="no-print inline-flex min-h-[44px] self-start sm:self-auto items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1652A8] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                {copy.reportProblemBtn}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#F3D8A8] bg-[#FEF7E8] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-[#92400E]">
                <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold">
                  {copy.callDoctorHeading}
                </h3>
              </div>
              <ul className="mt-3.5 space-y-3 text-sm text-[#78350F]">
                {callDoctorSigns.length === 0 ? (
                  <li className="text-[#92400E]">
                    None listed specifically under this group.
                  </li>
                ) : (
                  callDoctorSigns.map((sign) => {
                    const trWarn = activeTranslation?.warningSigns[sign.id];
                    return (
                      <li
                        key={sign.id}
                        className="border-t border-[#F3D8A8] pt-3 first:border-t-0 first:pt-0 break-words"
                      >
                        <p
                          lang={trWarn?.symptom ? language : 'en'}
                          className="font-bold text-[#0F172A]"
                        >
                          {trWarn?.symptom || sign.symptom}
                        </p>
                        <p
                          lang={trWarn?.action ? language : 'en'}
                          className="mt-0.5"
                        >
                          {trWarn?.action || sign.action}
                        </p>
                        {sign.sourceLine && (
                          <p className="mt-1 text-xs text-[#92400E]">
                            {copy.sourceLineLabel}:{' '}
                            <span lang="en">&ldquo;{sign.sourceLine}&rdquo;</span>
                          </p>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-[#DC2626]">
                <AlertTriangle className="h-5 w-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                <h3 className="font-display text-base font-semibold">
                  {copy.emergencyHeading}
                </h3>
              </div>
              <ul className="mt-3.5 space-y-3 text-sm text-[#7F1D1D]">
                {emergencySigns.length === 0 ? (
                  <li className="text-[#B91C1C]">
                    None listed specifically under this group. Call 108 in an emergency.
                  </li>
                ) : (
                  emergencySigns.map((sign) => {
                    const trWarn = activeTranslation?.warningSigns[sign.id];
                    return (
                      <li
                        key={sign.id}
                        className="border-t border-[#FECACA] pt-3 first:border-t-0 first:pt-0 break-words"
                      >
                        <p
                          lang={trWarn?.symptom ? language : 'en'}
                          className="font-bold text-[#0F172A]"
                        >
                          {trWarn?.symptom || sign.symptom}
                        </p>
                        <p
                          lang={trWarn?.action ? language : 'en'}
                          className="mt-0.5"
                        >
                          {trWarn?.action || sign.action}
                        </p>
                        {sign.sourceLine && (
                          <p className="mt-1 text-xs text-[#B91C1C]">
                            {copy.sourceLineLabel}:{' '}
                            <span lang="en">&ldquo;{sign.sourceLine}&rdquo;</span>
                          </p>
                        )}
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </div>

          {askDoctorSigns.length > 0 && (
            <div className="rounded-xl border border-[#C7D8FC] bg-[#EAF2FC] p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                {copy.unclearWarningHeading}
              </h3>
              <ul className="mt-3 space-y-3 text-sm text-[#0A544F]">
                {askDoctorSigns.map((sign) => {
                  const trWarn = activeTranslation?.warningSigns[sign.id];
                  return (
                    <li
                      key={sign.id}
                      className="border-t border-[#C7D8FC] pt-2.5 first:border-t-0 first:pt-0"
                    >
                      <p
                        lang={trWarn?.symptom ? language : 'en'}
                        className="font-bold text-[#0F172A]"
                      >
                        {trWarn?.symptom || sign.symptom}
                      </p>
                      <p
                        lang={trWarn?.action ? language : 'en'}
                        className="mt-0.5"
                      >
                        {trWarn?.action || sign.action}
                      </p>
                      {sign.sourceLine && (
                        <p className="mt-1 text-xs text-[#334155]">
                          {copy.sourceLineLabel}:{' '}
                          <span lang="en">&ldquo;{sign.sourceLine}&rdquo;</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* Diet, Fluids & Daily Restrictions */}
        <section className="print-break-inside-avoid rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            {copy.restrictionsHeading}
          </h2>
          {summary.restrictions && summary.restrictions.length > 0 ? (
            <ul className="mt-4 divide-y divide-[#EDF2F8] text-sm text-[#334155]">
              {summary.restrictions.map((item) => {
                const trRes = activeTranslation?.restrictions[item.id];
                return (
                  <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#1652A8]"
                      aria-hidden="true"
                    />
                    <div>
                      <p
                        lang={trRes?.instruction ? language : 'en'}
                        className="font-semibold text-[#0F172A]"
                      >
                        {trRes?.instruction || item.instruction}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {copy.sourceLineLabel}:{' '}
                        <span lang="en">&ldquo;{item.sourceLine}&rdquo;</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="mt-4 space-y-2.5 text-sm text-[#334155]">
              {summary.dietAndActivity.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#1652A8]"
                    aria-hidden="true"
                  />
                  <span lang="en">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* TAB 4: FOLLOW-UPS, PERSONAL QUESTIONS & ASK BEFORE YOU LEAVE */}
      <div className={activeTab === 'followups' ? 'space-y-6' : 'hidden print-show space-y-6'}>
        <section
          aria-labelledby="followup-heading"
          className="grid grid-cols-1 gap-5 lg:grid-cols-2 print-break-inside-avoid"
        >
          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 shrink-0 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              <h2
                id="followup-heading"
                className="font-display text-lg font-semibold text-[#0F172A]"
              >
                {copy.followUpHeading}
              </h2>
            </div>

            <div className="mt-4 space-y-4">
              {summary.followUps.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No follow-up dates were listed in this summary. Ask your doctor when to schedule the next check-up.
                </p>
              ) : (
                summary.followUps.map((visit) => {
                  const trFu = activeTranslation?.followUps[visit.id];
                  const bringItems =
                    trFu?.whatToBring && trFu.whatToBring.length > 0
                      ? trFu.whatToBring
                      : visit.whatToBring;
                  return (
                    <div
                      key={visit.id}
                      className="border-t border-[#EDF2F8] pt-4 first:border-t-0 first:pt-0"
                    >
                      <p
                        lang={trFu?.when ? language : 'en'}
                        className="text-xs font-medium text-[#1652A8]"
                      >
                        {trFu?.when || visit.when}
                      </p>
                      <h3 lang="en" className="mt-1 font-display text-base font-semibold text-[#0F172A]">
                        {visit.provider}
                      </h3>
                      <p
                        lang={trFu?.location ? language : 'en'}
                        className="mt-0.5 text-sm text-[#334155]"
                      >
                        {trFu?.location || visit.location}
                      </p>
                      {visit.sourceLine && (
                        <p className="mt-1 text-xs text-[#64748B]">
                          {copy.sourceLineLabel}:{' '}
                          <span lang="en">&ldquo;{visit.sourceLine}&rdquo;</span>
                        </p>
                      )}

                      <p className="mt-3 text-xs font-medium text-[#334155]">
                        {copy.whatToBring}
                      </p>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[#334155]">
                        {bringItems.map((item, i) => (
                          <li key={i} lang={trFu?.whatToBring?.length ? language : 'en'}>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              {copy.questionsHeading}
            </h3>
            <p className="mt-1 text-sm text-[#64748B]">{copy.questionsSub}</p>

            <form onSubmit={handleQuestionSubmit} className="no-print mt-4 flex flex-col gap-2 sm:flex-row">
              <label htmlFor="new-doc-question" className="sr-only">
                {copy.questionsHeading}
              </label>
              <input
                id="new-doc-question"
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder={copy.addQuestionPlaceholder}
                className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[#CBD5E1] bg-[#F5F7FB] px-3.5 text-sm text-[#0F172A] focus:bg-[#FFFFFF]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1652A8] whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                {copy.addBtn}
              </button>
            </form>

            <ul className="mt-4 divide-y divide-[#EDF2F8] text-sm">
              {(summary.followUps[0]?.questionsToAsk ?? []).length === 0 &&
                doctorQuestions.length === 0 && (
                  <li className="py-3 text-[#64748B]">
                    No questions added yet. Write any question you want to ask at the next visit.
                  </li>
                )}
              {(summary.followUps[0]?.questionsToAsk ?? []).map((q, idx) => (
                <li key={`preset-${idx}`} lang="en" className="py-2.5 text-[#334155] break-words">
                  {q}
                </li>
              ))}
              {doctorQuestions.map((q, idx) => (
                <li
                  key={`custom-${idx}`}
                  className="flex items-start justify-between gap-3 py-2.5 font-semibold text-[#0F172A]"
                >
                  <span lang="en" className="min-w-0 break-words">{q}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveDoctorQuestion(idx)}
                    aria-label={`Remove question: ${q}`}
                    className="no-print flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {onAddAskBeforeLeaving && onClarifyAskBeforeLeaving && (
          <AskBeforeLeavingPanel
            items={summaryAskItems}
            language={language}
            summaryId={summary.id}
            onAddItem={onAddAskBeforeLeaving}
            onClarifyItem={onClarifyAskBeforeLeaving}
          />
        )}
      </div>
    </div>
  );
}
