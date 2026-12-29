import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  ClipboardList,
  Info,
  Utensils,
} from 'lucide-react';
import type {
  AskBeforeLeavingCategory,
  AskBeforeLeavingItem,
  DischargeSummary,
  PageId,
} from '../types/gharcare';
import { SampleNotice } from '../components/SampleNotice';
import {
  analyzeConfirmedDiet,
  COMMON_ALLERGY_OPTIONS,
  getIndianMealIdeas,
  type CommonAllergyId,
  type DietPreference,
  type MealSlot,
} from '../utils/foodGuide';

interface FoodGuidePageProps {
  summary: DischargeSummary;
  askItems: AskBeforeLeavingItem[];
  onAddAskItem: (entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }) => Promise<void> | void;
  onOpenAskBeforeLeaving: () => void;
  onNavigate: (page: PageId) => void;
}

const MEAL_SLOT_META: Array<{
  id: MealSlot;
  title: string;
  timingHint: string;
}> = [
  { id: 'breakfast', title: 'Breakfast', timingHint: 'Morning' },
  { id: 'lunch', title: 'Lunch', timingHint: 'Midday' },
  { id: 'snack', title: 'Snack', timingHint: 'Afternoon / Evening' },
  { id: 'dinner', title: 'Dinner', timingHint: 'Light evening meal' },
];

export function FoodGuidePage({
  summary,
  askItems,
  onAddAskItem,
  onOpenAskBeforeLeaving,
  onNavigate,
}: FoodGuidePageProps) {
  const [preference, setPreference] = useState<DietPreference>('veg');
  const [selectedAllergies, setSelectedAllergies] = useState<CommonAllergyId[]>([]);
  const [customAllergies, setCustomAllergies] = useState('');
  const [autoQuestionAdded, setAutoQuestionAdded] = useState(false);
  const [autoAddError, setAutoAddError] = useState<string | null>(null);
  const attemptedAutoAddRef = useRef<string | null>(null);

  const analysis = useMemo(() => analyzeConfirmedDiet(summary), [summary]);

  const mealPlan = useMemo(
    () =>
      getIndianMealIdeas(
        analysis,
        preference,
        selectedAllergies,
        customAllergies
      ),
    [analysis, preference, selectedAllergies, customAllergies]
  );

  const askQuestionAlreadyExists = useMemo(() => {
    if (!analysis.askBeforeLeavingQuestion) return false;
    const target = analysis.askBeforeLeavingQuestion.question.trim().toLowerCase();
    return askItems.some(
      (item) =>
        (!item.summaryId || item.summaryId === summary.id) &&
        item.question.trim().toLowerCase() === target
    );
  }, [analysis.askBeforeLeavingQuestion, askItems, summary.id]);

  // Automatically add a diet question to Ask Before You Leave whenever diet advice is missing
  // or a condition requiring a special diet lacks details.
  useEffect(() => {
    if (analysis.gateStatus === 'ready' || !analysis.askBeforeLeavingQuestion) {
      setAutoQuestionAdded(false);
      setAutoAddError(null);
      return;
    }

    if (askQuestionAlreadyExists) {
      setAutoQuestionAdded(true);
      setAutoAddError(null);
      return;
    }

    const dedupKey = `${summary.id}::${analysis.gateStatus}::${analysis.askBeforeLeavingQuestion.question}`;
    if (attemptedAutoAddRef.current === dedupKey) {
      return;
    }
    attemptedAutoAddRef.current = dedupKey;

    let cancelled = false;
    void Promise.resolve(
      onAddAskItem({
        summaryId: summary.id,
        category: 'clarification-needed',
        question: analysis.askBeforeLeavingQuestion.question,
        sourceLine: analysis.askBeforeLeavingQuestion.sourceLine,
      })
    )
      .then(() => {
        if (!cancelled) {
          setAutoQuestionAdded(true);
          setAutoAddError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          attemptedAutoAddRef.current = null;
          setAutoAddError(
            'Could not save this question automatically right now. Tap below to add it to Ask Before You Leave.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    analysis.gateStatus,
    analysis.askBeforeLeavingQuestion,
    askQuestionAlreadyExists,
    onAddAskItem,
    summary.id,
  ]);

  const toggleAllergy = (id: CommonAllergyId) => {
    setSelectedAllergies((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleManualAddQuestion = async () => {
    if (!analysis.askBeforeLeavingQuestion) return;
    setAutoAddError(null);
    try {
      await onAddAskItem({
        summaryId: summary.id,
        category: 'clarification-needed',
        question: analysis.askBeforeLeavingQuestion.question,
        sourceLine: analysis.askBeforeLeavingQuestion.sourceLine,
      });
      setAutoQuestionAdded(true);
    } catch {
      setAutoAddError('Could not save that question right now. Please try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Calm Structured Header */}
      <header className="border-b border-[#E2E8F0] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 max-w-2xl space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1652A8]">
              <Utensils className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Confirmed discharge diet instructions
            </p>
            <h1 className="font-display text-balance text-[clamp(1.6rem,4.5vw,2.15rem)] font-semibold leading-tight tracking-tight text-[#0F172A]">
              Food Guide
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#334155] break-words">
              {summary.patientName} · Only diet instructions confirmed from the discharge summary are listed below, each with its exact source line.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAskBeforeLeaving}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#EDF2F8] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ClipboardList className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
              Ask Before You Leave
            </button>
          </div>
        </div>
      </header>

      <SampleNotice summary={summary} onUploadClick={() => onNavigate('upload')} />

      {/* 2. Confirmed Eat & Avoid Columns */}
      <section aria-label="Confirmed eat and avoid instructions" className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* Eat Column */}
        <div className="rounded-2xl border border-[#BFDBFE] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1652A8]" strokeWidth={2} aria-hidden="true" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0F172A]">
                Eat
              </h2>
            </div>
            <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
              {analysis.eatItems.length}{' '}
              {analysis.eatItems.length === 1 ? 'instruction' : 'instructions'}
            </span>
          </div>

          {analysis.eatItems.length === 0 ? (
            <p className="text-sm leading-relaxed text-[#64748B]">
              No specific foods or fluids to eat were confirmed in this discharge summary.
            </p>
          ) : (
            <ul className="divide-y divide-[#EDF2F8]">
              {analysis.eatItems.map((item) => (
                <li key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-base font-semibold leading-snug text-[#0F172A] break-words">
                    {item.instruction}
                  </p>
                  <p
                    lang="en"
                    className="rounded-lg bg-[#F5F7FB] px-3 py-2 text-xs leading-relaxed text-[#334155] break-words"
                  >
                    <span className="font-semibold text-[#1652A8]">Source line: </span>
                    &ldquo;{item.sourceLine}&rdquo;
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Avoid Column */}
        <div className="rounded-2xl border border-[#FECACA] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#FBE3E1] pb-3.5">
            <div className="flex items-center gap-2.5">
              <Ban className="h-5 w-5 shrink-0 text-[#DC2626]" strokeWidth={2} aria-hidden="true" />
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0F172A]">
                Avoid
              </h2>
            </div>
            <span className="font-mono text-xs font-medium text-[#64748B] tabular-nums">
              {analysis.avoidItems.length}{' '}
              {analysis.avoidItems.length === 1 ? 'instruction' : 'instructions'}
            </span>
          </div>

          {analysis.avoidItems.length === 0 ? (
            <p className="text-sm leading-relaxed text-[#64748B]">
              No specific foods or drinks to avoid were confirmed in this discharge summary.
            </p>
          ) : (
            <ul className="divide-y divide-[#FBE3E1]">
              {analysis.avoidItems.map((item) => (
                <li key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-base font-semibold leading-snug text-[#0F172A] break-words">
                    {item.instruction}
                  </p>
                  <p
                    lang="en"
                    className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs leading-relaxed text-[#5F2522] break-words"
                  >
                    <span className="font-semibold text-[#B91C1C]">Source line: </span>
                    &ldquo;{item.sourceLine}&rdquo;
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 3. Safety Gate Notice OR Indian Meal Ideas */}
      {analysis.gateStatus !== 'ready' ? (
        <section
          aria-labelledby="food-safety-gate-heading"
          className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <h2
                id="food-safety-gate-heading"
                className="font-display text-lg font-semibold text-[#0F172A]"
              >
                {analysis.gateStatus === 'special-diet-missing-details'
                  ? 'Meal suggestions hidden — special diet details needed'
                  : 'Meal suggestions hidden — no confirmed diet advice found'}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#334155]">
                {analysis.gateStatus === 'special-diet-missing-details'
                  ? 'Your discharge summary mentions a health condition that often requires a medically supervised diet, without full meal details. To keep care safe, no meal ideas are shown here.'
                  : 'Your discharge summary does not give confirmed diet instructions. To keep care safe, no meal ideas are shown here until your doctor or dietitian advises what to eat and avoid.'}
              </p>

              {analysis.specialConditionsNeedingDetails.length > 0 && (
                <ul className="mt-2 space-y-2">
                  {analysis.specialConditionsNeedingDetails.map((flag) => (
                    <li
                      key={flag.id}
                      className="rounded-xl border border-[#F2CECB] bg-[#FFFFFF] p-3.5 space-y-1"
                    >
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {flag.conditionLabel}
                      </p>
                      <p className="text-xs leading-relaxed text-[#334155]">
                        {flag.missingDetail}
                      </p>
                      <p lang="en" className="text-xs text-[#64748B] break-words">
                        <span className="font-semibold text-[#B91C1C]">Source line: </span>
                        &ldquo;{flag.sourceLine}&rdquo;
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {analysis.askBeforeLeavingQuestion && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1652A8]">
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {autoQuestionAdded || askQuestionAlreadyExists
                      ? 'Question added to Ask Before You Leave'
                      : 'Question prepared for Ask Before You Leave'}
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] break-words">
                    &ldquo;{analysis.askBeforeLeavingQuestion.question}&rdquo;
                  </p>
                  {autoAddError && (
                    <p className="text-xs font-medium text-[#B91C1C]">{autoAddError}</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onOpenAskBeforeLeaving}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1652A8] px-4 text-sm font-semibold text-white hover:bg-[#103F85] transition-colors cursor-pointer"
                >
                  Open Ask Before You Leave
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
                {autoAddError && (
                  <button
                    type="button"
                    onClick={() => void handleManualAddQuestion()}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
                  >
                    Retry adding question
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="indian-meal-ideas-heading"
          className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-6"
        >
          {/* Section Header + Mandatory Disclaimer */}
          <div className="space-y-3 border-b border-[#E2E8F0] pb-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <h2
                  id="indian-meal-ideas-heading"
                  className="font-display text-xl sm:text-2xl font-semibold text-[#0F172A]"
                >
                  Indian meal ideas
                </h2>
                <p className="text-sm text-[#334155]">
                  Matched to the confirmed diet instructions above, your meal preference, and allergies.
                </p>
              </div>

              {/* Veg / Non-Veg Toggle */}
              <div
                role="group"
                aria-label="Diet preference"
                className="grid grid-cols-2 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-1 sm:inline-grid sm:w-auto shrink-0"
              >
                {(
                  [
                    { id: 'veg', label: 'Veg' },
                    { id: 'non-veg', label: 'Non-veg' },
                  ] as Array<{ id: DietPreference; label: string }>
                ).map((opt) => {
                  const active = preference === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPreference(opt.id)}
                      aria-pressed={active}
                      className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#1652A8] text-white'
                          : 'text-[#334155] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="note"
              className="flex items-start gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EAF2FC] px-4 py-3 text-sm font-semibold text-[#1652A8]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1652A8]" aria-hidden="true" />
              <span>Suggestions only, confirm with your doctor or dietitian</span>
            </div>
          </div>

          {/* Allergies Filter Controls */}
          <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">
                Allergies &amp; foods to exclude
              </p>
              {(selectedAllergies.length > 0 || customAllergies.trim().length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAllergies([]);
                    setCustomAllergies('');
                  }}
                  className="text-xs font-semibold text-[#1652A8] hover:underline cursor-pointer"
                >
                  Clear all allergies
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {COMMON_ALLERGY_OPTIONS.map((opt) => {
                const checked = selectedAllergies.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleAllergy(opt.id)}
                    aria-pressed={checked}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#C9DDD5] bg-[#FFFFFF] text-[#334155] hover:border-[#1652A8] hover:text-[#0F172A]'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <label
                htmlFor="custom-allergies-input"
                className="block text-xs font-medium text-[#64748B]"
              >
                Other allergies or dislikes (comma-separated, e.g., ginger, banana, papaya, pumpkin)
              </label>
              <input
                id="custom-allergies-input"
                type="text"
                value={customAllergies}
                onChange={(e) => setCustomAllergies(e.target.value)}
                placeholder="Type any ingredient to exclude..."
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-sm text-[#0F172A] placeholder:text-[#7A91A6] focus:border-[#1652A8] focus:outline-none"
              />
            </div>
          </div>

          {/* Breakfast, Lunch, Snack, Dinner Structured Layout */}
          {mealPlan && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {MEAL_SLOT_META.map(({ id, title, timingHint }) => {
                const ideas = mealPlan[id];
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F9FCFB] p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-baseline justify-between gap-2 border-b border-[#E3EFEA] pb-2.5">
                      <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                        {title}
                      </h3>
                      <span className="text-xs font-medium text-[#64748B]">
                        {timingHint}
                      </span>
                    </div>

                    {ideas.length === 0 ? (
                      <p className="text-sm leading-relaxed text-[#64748B]">
                        No meal idea matches all selected allergies and confirmed restrictions. Please confirm suitable {title.toLowerCase()} choices with your doctor or dietitian.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E3EFEA]">
                        {ideas.map((idea) => (
                          <li key={idea.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                              <p className="text-base font-semibold text-[#0F172A] break-words">
                                {idea.name}
                              </p>
                              <span
                                className={`text-xs font-semibold ${
                                  idea.isNonVeg ? 'text-[#B91C1C]' : 'text-[#1652A8]'
                                }`}
                              >
                                {idea.isNonVeg ? 'Non-veg' : 'Veg'}
                              </span>
                            </div>
                            <p className="text-sm leading-relaxed text-[#334155] break-words">
                              {idea.description}
                            </p>
                            <p className="text-xs font-medium text-[#1652A8]">
                              {idea.matchReason}
                            </p>
                            {idea.prepNote && (
                              <p className="text-xs font-medium text-[#64748B]">
                                Note: {idea.prepNote}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="border-t border-[#E2E8F0] pt-4 text-xs font-medium text-[#64748B]">
            Suggestions only, confirm with your doctor or dietitian. Always follow your hospital discharge instructions if anything differs.
          </p>
        </section>
      )}
    </div>
  );
}
