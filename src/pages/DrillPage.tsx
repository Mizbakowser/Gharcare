import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileText,
  Flag,
  ListPlus,
  Loader2,
  Moon,
  PhoneCall,
  Pill,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import type {
  AskBeforeLeavingCategory,
  AskBeforeLeavingItem,
  DischargeSummary,
  DrillAnswerOutcome,
  DrillSavedAnswer,
  DrillSessionRecord,
  PageId,
} from '../types/gharcare';
import { SampleNotice } from '../components/SampleNotice';
import { EmptyState } from '../components/StatePanels';
import { AskBeforeLeavingPanel } from '../components/AskBeforeLeavingPanel';
import type { AppLanguage } from '../utils/i18n';
import {
  getCachedTranslation,
  translateCarePlan,
  type TranslatedPlan,
} from '../utils/translatePlan';
import {
  buildTwoAmDrill,
  collectUnclearItemsFromSummary,
  type DrillSituation,
} from '../utils/drillBuilder';
import { ASK_BEFORE_LEAVING_EXACT, DRILL_COPY } from '../utils/drillI18n';

interface DrillPageProps {
  summary: DischargeSummary;
  hasConfirmedSummary: boolean;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  askItems: AskBeforeLeavingItem[];
  onAddAskItem: (entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }) => Promise<void> | void;
  onClarifyAskItem: (itemId: string, clarifiedNote: string) => Promise<void> | void;
  savedSession: DrillSessionRecord | null;
  onSaveDrillSession: (payload: {
    language: AppLanguage;
    currentIndex: number;
    finished: boolean;
    answers: DrillSavedAnswer[];
  }) => Promise<void> | void;
  initialTab?: 'drill' | 'ask-list';
  tabOpenSeq?: number;
  onNavigate: (page: PageId) => void;
}

export function DrillPage({
  summary,
  hasConfirmedSummary,
  language,
  onChangeLanguage: _onChangeLanguage,
  askItems,
  onAddAskItem,
  onClarifyAskItem,
  savedSession,
  onSaveDrillSession,
  initialTab = 'drill',
  tabOpenSeq = 0,
  onNavigate,
}: DrillPageProps) {
  const copy = DRILL_COPY[language];

  const [activeTab, setActiveTab] = useState<'drill' | 'ask-list'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabOpenSeq]);

  const [translations, setTranslations] = useState<
    Partial<Record<Exclude<AppLanguage, 'en'>, TranslatedPlan>>
  >(() => {
    const initial: Partial<Record<Exclude<AppLanguage, 'en'>, TranslatedPlan>> = {};
    const te = getCachedTranslation(summary, 'te');
    const hi = getCachedTranslation(summary, 'hi');
    if (te) initial.te = te;
    if (hi) initial.hi = hi;
    return initial;
  });
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [failedLangs, setFailedLangs] = useState<
    Partial<Record<Exclude<AppLanguage, 'en'>, true>>
  >({});

  const activeTranslation = language === 'en' ? null : (translations[language] ?? null);

  useEffect(() => {
    setTranslations(() => {
      const initial: Partial<Record<Exclude<AppLanguage, 'en'>, TranslatedPlan>> = {};
      const te = getCachedTranslation(summary, 'te');
      const hi = getCachedTranslation(summary, 'hi');
      if (te) initial.te = te;
      if (hi) initial.hi = hi;
      return initial;
    });
    setFailedLangs({});
    setTranslationError(null);
  }, [summary]);

  useEffect(() => {
    if (!hasConfirmedSummary || language === 'en') {
      setTranslating(false);
      setTranslationError(null);
      return;
    }
    if (translations[language] || failedLangs[language]) {
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);
    setTranslationError(null);

    translateCarePlan(summary, language)
      .then((plan) => {
        if (cancelled) return;
        setTranslations((prev) => ({ ...prev, [language]: plan }));
      })
      .catch((err) => {
        if (cancelled) return;
        setFailedLangs((prev) => ({ ...prev, [language]: true }));
        setTranslationError(
          err instanceof Error ? err.message : copy.translationErrorNote
        );
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    hasConfirmedSummary,
    language,
    summary,
    translations,
    failedLangs,
    copy.translationErrorNote,
  ]);

  const handleRetryTranslation = () => {
    if (language === 'en') return;
    setFailedLangs((prev) => {
      const next = { ...prev };
      delete next[language];
      return next;
    });
    setTranslationError(null);
  };

  const situations = useMemo(
    () => (hasConfirmedSummary ? buildTwoAmDrill(summary, language, activeTranslation) : []),
    [hasConfirmedSummary, summary, language, activeTranslation]
  );

  const matchingSavedSession =
    savedSession && savedSession.summaryId === summary.id ? savedSession : null;

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (!matchingSavedSession || matchingSavedSession.finished) return 0;
    return Math.min(matchingSavedSession.currentIndex, 2);
  });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [answersMap, setAnswersMap] = useState<Record<string, DrillSavedAnswer>>(() => {
    if (!matchingSavedSession) return {};
    const map: Record<string, DrillSavedAnswer> = {};
    for (const a of matchingSavedSession.answers) {
      map[a.situationId] = a;
    }
    return map;
  });
  const [finished, setFinished] = useState<boolean>(() =>
    Boolean(matchingSavedSession?.finished && matchingSavedSession.answers.length > 0)
  );
  const [resumedBanner, setResumedBanner] = useState<boolean>(() =>
    Boolean(matchingSavedSession && matchingSavedSession.answers.length > 0)
  );
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [alreadyExistedForCurrent, setAlreadyExistedForCurrent] = useState(false);

  const queuedQuestionsRef = useRef<Set<string>>(new Set());
  const seededSummaryRef = useRef<string | null>(null);

  const existingQuestionKeys = useMemo(
    () => new Set(askItems.map((i) => i.question.trim().toLowerCase())),
    [askItems]
  );

  const hydratedSessionIdRef = useRef<string | null>(
    matchingSavedSession ? matchingSavedSession.id : null
  );
  useEffect(() => {
    if (!matchingSavedSession) return;
    if (hydratedSessionIdRef.current === matchingSavedSession.id) return;
    hydratedSessionIdRef.current = matchingSavedSession.id;

    const map: Record<string, DrillSavedAnswer> = {};
    for (const a of matchingSavedSession.answers) {
      map[a.situationId] = a;
    }
    setAnswersMap(map);
    setFinished(
      Boolean(matchingSavedSession.finished && matchingSavedSession.answers.length > 0)
    );
    setCurrentIndex(
      matchingSavedSession.finished ? 0 : Math.min(matchingSavedSession.currentIndex, 2)
    );
    setResumedBanner(matchingSavedSession.answers.length > 0);
  }, [matchingSavedSession]);

  useEffect(() => {
    if (!hasConfirmedSummary) return;
    if (seededSummaryRef.current === summary.id) return;
    seededSummaryRef.current = summary.id;

    const seeds = collectUnclearItemsFromSummary(summary);
    for (const seed of seeds) {
      const key = seed.question.trim().toLowerCase();
      if (existingQuestionKeys.has(key) || queuedQuestionsRef.current.has(key)) continue;
      queuedQuestionsRef.current.add(key);
      void Promise.resolve(
        onAddAskItem({
          summaryId: summary.id,
          category: seed.category,
          question: seed.question,
          sourceLine: seed.sourceLine,
        })
      ).catch(() => {
        queuedQuestionsRef.current.delete(key);
      });
    }
  }, [hasConfirmedSummary, summary, existingQuestionKeys, onAddAskItem]);

  const currentSituation: DrillSituation | undefined = situations[currentIndex];
  const currentAnswer = currentSituation ? answersMap[currentSituation.id] : undefined;

  const ensureAddedToAskList = (
    category: AskBeforeLeavingCategory,
    question: string,
    sourceLine: string
  ): boolean => {
    const cleanQ = question.trim();
    const key = cleanQ.toLowerCase();
    const alreadyExists =
      existingQuestionKeys.has(key) || queuedQuestionsRef.current.has(key);
    if (!alreadyExists) {
      queuedQuestionsRef.current.add(key);
      void Promise.resolve(
        onAddAskItem({
          summaryId: summary.id,
          category,
          question: cleanQ,
          sourceLine,
        })
      ).catch(() => {
        queuedQuestionsRef.current.delete(key);
      });
    }
    return alreadyExists;
  };

  const handleSubmitAnswer = () => {
    if (selectedIndex === null || !currentSituation) return;

    let outcome: DrillAnswerOutcome;
    if (currentSituation.paperDoesNotSay || currentSituation.correctIndex === null) {
      outcome = 'needs-clarification';
      const existed = ensureAddedToAskList(
        currentSituation.askCategory,
        currentSituation.askQuestion,
        currentSituation.sourceLine
      );
      setAlreadyExistedForCurrent(existed);
    } else if (selectedIndex === currentSituation.correctIndex) {
      outcome = 'understood';
      setAlreadyExistedForCurrent(false);
    } else {
      outcome = 'needs-practice';
      setAlreadyExistedForCurrent(false);
    }

    const answerRecord: DrillSavedAnswer = {
      situationId: currentSituation.id,
      kind: currentSituation.kind,
      targetLabel: currentSituation.targetLabel,
      selectedIndex,
      outcome,
      sourceLine: currentSituation.sourceLine,
      sourceText: currentSituation.correctAction,
    };

    const nextMap: Record<string, DrillSavedAnswer> = {
      ...answersMap,
      [currentSituation.id]: answerRecord,
    };
    setAnswersMap(nextMap);
    setChecked(true);
    setResumedBanner(false);

    const orderedAnswers = situations
      .map((s) => nextMap[s.id])
      .filter((a): a is DrillSavedAnswer => Boolean(a));

    void Promise.resolve(
      onSaveDrillSession({
        language,
        currentIndex,
        finished: false,
        answers: orderedAnswers,
      })
    ).catch(() => {});
  };

  const handleNext = () => {
    const orderedAnswers = situations
      .map((s) => answersMap[s.id])
      .filter((a): a is DrillSavedAnswer => Boolean(a));

    if (currentIndex + 1 >= situations.length) {
      setFinished(true);
      void Promise.resolve(
        onSaveDrillSession({
          language,
          currentIndex: situations.length,
          finished: true,
          answers: orderedAnswers,
        })
      ).catch(() => {});
      return;
    }

    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    setSelectedIndex(null);
    setChecked(false);
    setAlreadyExistedForCurrent(false);

    void Promise.resolve(
      onSaveDrillSession({
        language,
        currentIndex: nextIdx,
        finished: false,
        answers: orderedAnswers,
      })
    ).catch(() => {});
  };

  const handleRetake = () => {
    setCurrentIndex(0);
    setSelectedIndex(null);
    setChecked(false);
    setAnswersMap({});
    setFinished(false);
    setResumedBanner(false);
    setAlreadyExistedForCurrent(false);
    setActiveTab('drill');

    void Promise.resolve(
      onSaveDrillSession({
        language,
        currentIndex: 0,
        finished: false,
        answers: [],
      })
    ).catch(() => {});
  };

  const handleFlagTranslation = (situation: DrillSituation) => {
    ensureAddedToAskList(
      'clarification-needed',
      copy.askQuestionTranslationUnclear(situation.targetLabel),
      situation.sourceLine
    );
    setFlaggedIds((prev) => ({ ...prev, [situation.id]: true }));
  };

  const summaryAskItems = useMemo(
    () => askItems.filter((item) => !item.summaryId || item.summaryId === summary.id),
    [askItems, summary.id]
  );
  const unresolvedAskItems = summaryAskItems.filter((i) => i.status === 'unresolved');

  const answeredList = situations
    .map((s) => answersMap[s.id])
    .filter((a): a is DrillSavedAnswer => Boolean(a));

  const attemptedCount = answeredList.length;
  const correctCount = answeredList.filter((a) => a.outcome === 'understood').length;
  const incorrectCount = answeredList.filter((a) => a.outcome === 'needs-practice').length;
  const unresolvedDrillCount = answeredList.filter(
    (a) => a.outcome === 'needs-clarification'
  ).length;
  const totalClarificationCount = Math.max(unresolvedAskItems.length, unresolvedDrillCount);

  const understoodMedicines = situations.filter(
    (s) => s.kind === 'medicine' && answersMap[s.id]?.outcome === 'understood'
  );
  const understoodWarnings = situations.filter(
    (s) => s.kind === 'warning' && answersMap[s.id]?.outcome === 'understood'
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8 text-[#EBF4F7]">
      {/* 1. Calm Nocturnal Header */}
      <header className="border-b border-[#1A3148] pb-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#5EEAD4]">
              <Moon className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
              Night-mode practice
            </p>
            <h1 className="mt-1 font-display text-balance text-[clamp(1.65rem,4.5vw,2.2rem)] font-semibold leading-tight tracking-tight text-[#F1F8FA]">
              {copy.pageTitle}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#A8C0D4] break-words">
              {hasConfirmedSummary
                ? copy.pageSubtitle(summary.patientName)
                : copy.missingDocDescription}
            </p>
          </div>
        </div>

        {hasConfirmedSummary && translating && (
          <span
            role="status"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#5EEAD4]"
          >
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
            {copy.translatingNote}
          </span>
        )}
      </header>

      {/* 2. Urgent Emergency Disclaimer (Coral reserved strictly for urgent Call 108) */}
      <div
        role="note"
        className="flex flex-col gap-3 rounded-xl border border-[#7D3330] bg-[#241215] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-[#F06A66]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-0.5">
            {copy.practiceBannerLocalized && (
              <p className="text-sm font-bold text-[#FDECEC] break-words">
                {copy.practiceBannerLocalized}
              </p>
            )}
            <p
              lang="en"
              className={`break-words ${
                copy.practiceBannerLocalized
                  ? 'text-xs font-semibold text-[#F6B4B1]'
                  : 'text-sm font-bold text-[#FDECEC]'
              }`}
            >
              {copy.practiceBannerExact}
            </p>
          </div>
        </div>

        <a
          href="tel:108"
          className="inline-flex min-h-[44px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D94F48] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#BF3E38] whitespace-nowrap"
        >
          <PhoneCall className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          {copy.call108}
        </a>
      </div>

      {hasConfirmedSummary && translationError && !translating && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-[#5C4722] bg-[#221B10] p-4 text-sm text-[#F5D69E] sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-semibold break-words">{copy.translationErrorNote}</p>
          <button
            type="button"
            onClick={handleRetryTranslation}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#80622F] bg-[#2F2413] px-3 text-xs font-semibold text-[#FDE6B8] hover:bg-[#3B2D18] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.retryTranslationBtn}
          </button>
        </div>
      )}

      {hasConfirmedSummary && (
        <SampleNotice
          summary={summary}
          onUploadClick={() => onNavigate('upload')}
          nightMode
        />
      )}

      {/* Clean Night-Mode Sub-Tabs: Practice vs Ask Before You Leave */}
      {hasConfirmedSummary && (
        <div
          role="tablist"
          aria-label="2 AM Drill sections"
          className="flex gap-1 overflow-x-auto border-b border-[#1A3148]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'drill'}
            onClick={() => setActiveTab('drill')}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'drill'
                ? 'border-[#2DD4BF] text-[#F1F8FA]'
                : 'border-transparent text-[#8BA6BD] hover:border-[#274663] hover:text-[#DCE9F2]'
            }`}
          >
            <Moon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            {copy.viewDrillTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ask-list'}
            onClick={() => setActiveTab('ask-list')}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'ask-list'
                ? 'border-[#2DD4BF] text-[#F1F8FA]'
                : 'border-transparent text-[#8BA6BD] hover:border-[#274663] hover:text-[#DCE9F2]'
            }`}
          >
            <ClipboardList className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            {copy.viewAskListTab(unresolvedAskItems.length)}
          </button>
        </div>
      )}

      {/* 3. Main Focused Night-Mode Stage (One Question at a Time) */}
      {!hasConfirmedSummary ? (
        <EmptyState
          icon={Moon}
          title={copy.missingDocTitle}
          description={copy.missingDocDescription}
          nightMode
          action={
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#2DD4BF] px-5 text-sm font-semibold text-[#081320] hover:bg-[#5EEAD4] transition-colors cursor-pointer"
            >
              {copy.goToUploadBtn}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </button>
          }
        />
      ) : activeTab === 'ask-list' ? (
        <AskBeforeLeavingPanel
          items={summaryAskItems}
          language={language}
          summaryId={summary.id}
          nightMode
          onAddItem={onAddAskItem}
          onClarifyItem={onClarifyAskItem}
        />
      ) : situations.length === 0 ? (
        <EmptyState
          icon={Moon}
          title={copy.emptyItemsTitle}
          description={copy.emptyItemsDescription}
          nightMode
          action={
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#2DD4BF] px-5 text-sm font-semibold text-[#081320] hover:bg-[#5EEAD4] transition-colors cursor-pointer"
            >
              {copy.goToUploadBtn}
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </button>
          }
        />
      ) : !finished && currentSituation ? (
        <section
          aria-live="polite"
          className="rounded-2xl border border-[#1E3750] bg-[#0F2237] p-5 sm:p-8 text-[#F1F8FA]"
        >
          {resumedBanner && (
            <p className="mb-4 rounded-lg border border-[#25415C] bg-[#132A42] px-3.5 py-2 text-xs font-semibold text-[#C8DCEB]">
              {copy.resumedSessionNote}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
            <span className="inline-flex items-center gap-2 text-[#5EEAD4]">
              <Moon className="h-4 w-4 shrink-0 text-[#2DD4BF]" strokeWidth={2} aria-hidden="true" />
              {copy.clockBadge} · {currentSituation.topicLabel}
            </span>
            <span className="font-mono text-xs sm:text-sm tabular-nums text-[#9BB4C8]">
              {copy.situationProgress(currentIndex + 1, situations.length)}
            </span>
          </div>

          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#19324D]"
            role="progressbar"
            aria-valuenow={Math.round(
              ((currentIndex + (checked ? 1 : 0)) / situations.length) * 100
            )}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={copy.pageTitle}
          >
            <div
              className="h-full rounded-full bg-[#2DD4BF] transition-all duration-200"
              style={{
                width: `${((currentIndex + (checked ? 1 : 0)) / situations.length) * 100}%`,
              }}
            />
          </div>

          {/* Focused Single Question Prompt */}
          <h2 className="mt-6 font-display text-[clamp(1.35rem,3.8vw,1.75rem)] font-semibold leading-[1.32] text-[#F1F8FA] break-words">
            {currentSituation.scenario}
          </h2>

          {currentSituation.translationFlagged && !translating && (
            <div className="mt-4 flex flex-col gap-2.5 rounded-lg border border-[#5C4722] bg-[#221B10] p-3.5 text-xs text-[#F5D69E] sm:flex-row sm:items-center sm:justify-between">
              <p className="font-semibold leading-relaxed break-words">
                {copy.translationUnavailableFlag}
              </p>
              <button
                type="button"
                disabled={Boolean(flaggedIds[currentSituation.id])}
                onClick={() => handleFlagTranslation(currentSituation)}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#80622F] bg-[#2F2413] px-3 text-xs font-semibold text-[#FDE6B8] hover:bg-[#3B2D18] disabled:opacity-60 cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {flaggedIds[currentSituation.id]
                  ? copy.flaggedForClarificationDone
                  : copy.flagForClarificationBtn}
              </button>
            </div>
          )}

          {/* Large Calm Night-Mode Choices */}
          <div
            className="mt-6 space-y-3"
            role="radiogroup"
            aria-label={copy.choicesLabel}
          >
            {currentSituation.choices.map((choice, idx) => {
              const isSelected = selectedIndex === idx;
              const isSupportedAnswer =
                !currentSituation.paperDoesNotSay &&
                idx === currentSituation.correctIndex;

              let styleClass =
                'border-[#223C57] bg-[#132942] text-[#EBF4F7] hover:border-[#2DD4BF] hover:bg-[#173350]';

              if (!checked && isSelected) {
                styleClass = 'border-[#2DD4BF] bg-[#123847] text-white';
              } else if (checked && isSupportedAnswer) {
                styleClass = 'border-[#2DD4BF] bg-[#0D3332] text-[#E6FAF7]';
              } else if (checked && isSelected) {
                styleClass = 'border-[#60A5FA] bg-[#2D2415] text-[#FDF2DC]';
              } else if (checked) {
                styleClass = 'border-[#182E45] bg-[#0C1D30] text-[#7E99B0]';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={checked}
                  onClick={() => setSelectedIndex(idx)}
                  className={`flex min-h-[62px] w-full items-center gap-3.5 rounded-xl border-2 px-4 py-3.5 text-left text-base font-semibold transition-colors ${styleClass} ${
                    checked ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold ${
                      !checked && isSelected
                        ? 'bg-[#2DD4BF] text-[#081320]'
                        : checked && isSupportedAnswer
                        ? 'bg-[#2DD4BF] text-[#081320]'
                        : checked && isSelected
                        ? 'bg-[#60A5FA] text-[#081320]'
                        : 'bg-[#1D3854] text-[#C8DCEB]'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="min-w-0 leading-snug break-words">{choice}</span>
                </button>
              );
            })}
          </div>

          {/* Calm Dark Feedback Panel */}
          {checked && currentAnswer && (
            <div
              role="status"
              className={`mt-6 rounded-xl border p-4 sm:p-5 space-y-4 ${
                currentAnswer.outcome === 'understood'
                  ? 'border-[#1F5E57] bg-[#0B2B2C] text-[#D4F5F0]'
                  : 'border-[#5C4722] bg-[#221B10] text-[#F7DFB3]'
              }`}
            >
              <div className="flex items-start gap-3">
                {currentAnswer.outcome === 'understood' ? (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#2DD4BF]"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#60A5FA]"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 space-y-2">
                  <p className="font-display text-base sm:text-lg font-semibold text-[#F1F8FA] break-words">
                    {currentAnswer.outcome === 'understood'
                      ? copy.understoodHeading
                      : currentAnswer.outcome === 'needs-clarification'
                      ? copy.needsClarificationHeading
                      : copy.needsPracticeHeading}
                  </p>

                  {currentSituation.paperDoesNotSay ? (
                    <div className="space-y-1.5 text-[#F1F8FA]">
                      <p className="text-base font-bold">
                        {copy.askBeforeLeavingLocalized ? (
                          <>
                            <span>{copy.askBeforeLeavingLocalized}</span>{' '}
                            <span lang="en" className="text-sm font-semibold text-[#60A5FA]">
                              ({ASK_BEFORE_LEAVING_EXACT})
                            </span>
                          </>
                        ) : (
                          ASK_BEFORE_LEAVING_EXACT
                        )}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5EEAD4]">
                        <ListPlus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {alreadyExistedForCurrent
                            ? copy.alreadyInAskListNote
                            : copy.addedToAskListNote}
                        </span>
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm sm:text-base leading-relaxed text-[#EBF4F7] break-words">
                      <strong className="font-bold text-white">{copy.correctActionLabel}:</strong>{' '}
                      {currentSituation.correctAction}
                    </p>
                  )}

                  <p className="text-sm leading-relaxed text-[#C2D6E6] break-words">
                    <strong className="font-semibold text-[#F1F8FA]">
                      {copy.whyAppliesLabel}:
                    </strong>{' '}
                    {currentSituation.explanation}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#1E3750] bg-[#081320] p-3.5 space-y-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#5EEAD4]">
                    <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                    {copy.sourceLineOriginalLabel}
                  </p>
                  {currentSituation.sourceLine ? (
                    <p lang="en" className="mt-1.5 text-sm leading-relaxed text-[#F1F8FA] break-words">
                      <mark className="rounded bg-[#164247] px-1.5 py-0.5 font-semibold text-[#CCFBF1]">
                        &ldquo;{currentSituation.sourceLine}&rdquo;
                      </mark>
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-medium text-[#8BA6BD] break-words">
                      {copy.noSourceLineWritten}
                    </p>
                  )}
                </div>

                {language !== 'en' && currentSituation.sourceLineTranslation && (
                  <div className="border-t border-[#1A3148] pt-2">
                    <p className="text-xs font-medium text-[#8BA6BD]">
                      {copy.sourceLineTranslatedLabel}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#DCE9F2] break-words">
                      {currentSituation.sourceLineTranslation}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Primary Single-Step Control */}
          <div className="mt-6 flex justify-end gap-3">
            {!checked ? (
              <button
                type="button"
                disabled={selectedIndex === null}
                onClick={handleSubmitAnswer}
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center rounded-xl bg-[#2DD4BF] px-6 text-base font-semibold text-[#081320] transition-colors hover:bg-[#5EEAD4] disabled:bg-[#1E3750] disabled:text-[#7E99B0] disabled:cursor-not-allowed cursor-pointer"
              >
                {copy.checkAnswerBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] px-6 text-base font-semibold text-[#081320] transition-colors hover:bg-[#5EEAD4] cursor-pointer"
              >
                {currentIndex + 1 >= situations.length
                  ? copy.seeReadinessBtn
                  : copy.nextSituationBtn}
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      ) : (
        /* Dark Night-Mode Readiness Report */
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#1E3750] bg-[#0F2237] p-5 sm:p-7 space-y-6">
            <div className="border-b border-[#1A3148] pb-4">
              <p className="text-xs font-semibold text-[#5EEAD4]">
                {copy.readinessLabel}
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#F1F8FA]">
                {copy.readinessTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A8C0D4]">
                {copy.readinessSubtitle}
              </p>
            </div>

            {totalClarificationCount > 0 && (
              <div
                role="alert"
                className="rounded-xl border border-[#5C4722] bg-[#221B10] p-4 space-y-1"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#60A5FA]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-base font-semibold text-[#FDE6B8]">
                      {copy.unresolvedReminderTitle}
                    </p>
                    <p className="text-sm leading-relaxed text-[#F5D69E]">
                      {copy.unresolvedReminderBody(totalClarificationCount)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <dl className="grid grid-cols-2 divide-y divide-[#1E3750] rounded-xl border border-[#1E3750] bg-[#0B192B] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
              <div className="p-3.5">
                <dt className="text-xs font-medium text-[#8BA6BD]">
                  {copy.metricAttempted}
                </dt>
                <dd className="mt-1 font-mono text-xl font-medium text-[#F1F8FA] tabular-nums">
                  {attemptedCount}/{situations.length}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="text-xs font-medium text-[#5EEAD4]">
                  {copy.metricCorrect}
                </dt>
                <dd className="mt-1 font-mono text-xl font-medium text-[#5EEAD4] tabular-nums">
                  {correctCount}/{situations.length}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="text-xs font-medium text-[#60A5FA]">
                  {copy.metricIncorrect}
                </dt>
                <dd className="mt-1 font-mono text-xl font-medium text-[#60A5FA] tabular-nums">
                  {incorrectCount}/{situations.length}
                </dd>
              </div>
              <div className="p-3.5">
                <dt className="text-xs font-medium text-[#F5D69E]">
                  {copy.metricUnresolved}
                </dt>
                <dd className="mt-1 font-mono text-xl font-medium text-[#F5D69E] tabular-nums">
                  {unresolvedDrillCount}
                </dd>
              </div>
              <div className="col-span-2 p-3.5 sm:col-span-1">
                <dt className="text-xs font-medium text-[#2DD4BF]">
                  {copy.metricClarificationTotal}
                </dt>
                <dd className="mt-1 font-mono text-xl font-medium text-[#2DD4BF] tabular-nums">
                  {totalClarificationCount}
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-[#1E3750] bg-[#0B192B] p-4 space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F1F8FA]">
                  <Pill className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  {copy.understoodMedicinesHeading}
                </h3>
                {understoodMedicines.length === 0 ? (
                  <p className="text-sm text-[#8BA6BD]">{copy.understoodMedicinesEmpty}</p>
                ) : (
                  <ul className="space-y-1.5 text-sm font-semibold text-[#5EEAD4]">
                    {understoodMedicines.map((item) => (
                      <li key={item.id} lang="en" className="flex items-start gap-2 break-words">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.targetLabel}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-[#1E3750] bg-[#0B192B] p-4 space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F1F8FA]">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                  {copy.understoodWarningsHeading}
                </h3>
                {understoodWarnings.length === 0 ? (
                  <p className="text-sm text-[#8BA6BD]">{copy.understoodWarningsEmpty}</p>
                ) : (
                  <ul className="space-y-1.5 text-sm font-semibold text-[#5EEAD4]">
                    {understoodWarnings.map((item) => (
                      <li key={item.id} lang="en" className="flex items-start gap-2 break-words">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.targetLabel}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-base font-semibold text-[#F1F8FA]">
                {copy.situationBreakdownHeading}
              </h3>
              <ul className="divide-y divide-[#1A3148] border-y border-[#1A3148]">
                {situations.map((s) => {
                  const rec = answersMap[s.id];
                  const outcome: DrillAnswerOutcome =
                    rec?.outcome ??
                    (s.paperDoesNotSay ? 'needs-clarification' : 'needs-practice');

                  const statusLabel =
                    outcome === 'understood'
                      ? copy.statusUnderstood
                      : outcome === 'needs-practice'
                      ? copy.statusNeedsPractice
                      : copy.statusNeedsClarification;

                  const statusTextClass =
                    outcome === 'understood' ? 'text-[#5EEAD4]' : 'text-[#60A5FA]';

                  return (
                    <li key={s.id} className="space-y-2 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#8BA6BD]">
                          {s.topicLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusTextClass}`}
                        >
                          {outcome === 'understood' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          {statusLabel}
                        </span>
                      </div>

                      <p className="font-display text-base font-semibold text-[#F1F8FA] break-words">
                        {s.scenario}
                      </p>

                      <p className="text-sm text-[#DCE9F2] break-words">
                        <strong className="font-semibold text-white">
                          {s.paperDoesNotSay
                            ? ASK_BEFORE_LEAVING_EXACT
                            : `${copy.correctActionLabel}:`}
                        </strong>{' '}
                        {!s.paperDoesNotSay ? s.correctAction : ''}
                      </p>

                      <p className="text-sm leading-relaxed text-[#A8C0D4] break-words">
                        <strong className="font-semibold text-[#EBF4F7]">
                          {copy.whyAppliesLabel}:
                        </strong>{' '}
                        {s.explanation}
                      </p>

                      <div className="rounded-lg border border-[#1E3750] bg-[#081320] px-3.5 py-2.5 space-y-1.5">
                        <p className="text-xs font-medium text-[#5EEAD4]">
                          {copy.sourceLineOriginalLabel}
                        </p>
                        {s.sourceLine ? (
                          <p
                            lang="en"
                            className="text-xs leading-relaxed text-[#F1F8FA] break-words"
                          >
                            <mark className="rounded bg-[#164247] px-1 py-0.5 font-semibold text-[#CCFBF1]">
                              &ldquo;{s.sourceLine}&rdquo;
                            </mark>
                          </p>
                        ) : (
                          <p className="text-xs text-[#8BA6BD]">{copy.noSourceLineWritten}</p>
                        )}
                        {language !== 'en' && s.sourceLineTranslation && (
                          <p className="border-t border-[#1A3148] pt-1.5 text-xs text-[#A8C0D4] break-words">
                            <strong className="font-semibold text-[#EBF4F7]">
                              {copy.sourceLineTranslatedLabel}:
                            </strong>{' '}
                            {s.sourceLineTranslation}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#25415C] bg-[#0B192B] px-5 text-sm font-semibold text-[#EBF4F7] hover:border-[#2DD4BF] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                {copy.retakeDrillBtn}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] px-6 text-sm font-semibold text-[#081320] hover:bg-[#5EEAD4] transition-colors cursor-pointer"
              >
                {copy.backToCarePlanBtn}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          <AskBeforeLeavingPanel
            items={summaryAskItems}
            language={language}
            summaryId={summary.id}
            nightMode
            onAddItem={onAddAskItem}
            onClarifyItem={onClarifyAskItem}
          />

          {/* Final Night-Mode Disclaimer */}
          <div
            role="note"
            className="rounded-xl border border-[#7D3330] bg-[#241215] p-5 space-y-1.5"
          >
            <p lang="en" className="font-display text-base font-semibold text-[#F6B4B1]">
              &ldquo;{copy.practiceBannerExact}&rdquo;
            </p>
            {copy.practiceBannerLocalized && (
              <p className="text-sm font-semibold text-[#FDECEC]">
                {copy.practiceBannerLocalized}
              </p>
            )}
            <p lang="en" className="text-sm font-semibold leading-relaxed text-[#EBF4F7]">
              {copy.finalCareDisclaimerExact}
            </p>
            {copy.finalCareDisclaimerLocalized && (
              <p className="text-sm leading-relaxed text-[#C2D6E6]">
                {copy.finalCareDisclaimerLocalized}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
