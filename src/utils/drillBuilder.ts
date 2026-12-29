import {
  ASK_DOCTOR_LABEL,
  type AskBeforeLeavingCategory,
  type DischargeSummary,
  type Medication,
  type WarningSign,
} from '../types/gharcare';
import type { AppLanguage } from './i18n';
import type { TranslatedPlan } from './translatePlan';
import { ASK_BEFORE_LEAVING_EXACT, DRILL_COPY } from './drillI18n';

export interface DrillSituation {
  id: string;
  kind: 'warning' | 'medicine' | 'gap';
  /** Exact medicine or warning label for the readiness report */
  targetLabel: string;
  topicLabel: string;
  scenario: string;
  choices: [string, string, string];
  /** Index of explicitly supported answer, or null when the paper does not establish an action */
  correctIndex: number | null;
  correctAction: string;
  /** Clear, grounded explanation of why the instruction applies (or why doctor clarification is required) */
  explanation: string;
  /** True when the discharge paper does not clearly establish what to do */
  paperDoesNotSay: boolean;
  /** Exact verbatim original source line from the discharge paper (empty if missing from paper) */
  sourceLine: string;
  /** Translated meaning of the source line when viewing Telugu or Hindi */
  sourceLineTranslation: string;
  /** True when non-English language is active and a reliable translation could not be produced */
  translationFlagged: boolean;
  askCategory: AskBeforeLeavingCategory;
  askQuestion: string;
}

export interface UnclearSummarySeed {
  category: AskBeforeLeavingCategory;
  question: string;
  sourceLine: string;
}

function stableHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function isUnclearValue(val: string | undefined): boolean {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return true;
  return trimmed.toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase();
}

function shuffleThreeChoices(
  seed: string,
  primaryChoice: string,
  wrongA: string,
  wrongB: string
): { choices: [string, string, string]; primaryIndex: number } {
  const items = [primaryChoice, wrongA, wrongB];
  const offset = stableHash(seed) % 3;
  const arranged: [string, string, string] = ['', '', ''];
  let primaryIndex = 0;

  for (let i = 0; i < 3; i += 1) {
    const target = (i + offset) % 3;
    arranged[target] = items[i];
    if (i === 0) primaryIndex = target;
  }

  return { choices: arranged, primaryIndex };
}

function formatAskBeforeLeavingChoice(lang: AppLanguage): string {
  const copy = DRILL_COPY[lang];
  if (lang === 'en') return ASK_BEFORE_LEAVING_EXACT;
  return `${copy.askBeforeLeavingLocalized} (${ASK_BEFORE_LEAVING_EXACT})`;
}

function buildWarningSituation(
  warn: WarningSign,
  lang: AppLanguage,
  translated: TranslatedPlan | null
): DrillSituation {
  const copy = DRILL_COPY[lang];
  const tr = translated?.warningSigns[warn.id];
  const hasTranslation = Boolean(tr?.symptom && tr?.action);
  const displaySymptom = tr?.symptom || warn.symptom;
  const displayAction = tr?.action || warn.action;
  const sourceLine = (warn.sourceLine ?? '').trim();
  const sourceLineTranslation =
    lang !== 'en' && tr?.symptom
      ? tr.action && !isUnclearValue(warn.action)
        ? `${tr.symptom} — ${tr.action}`
        : tr.symptom
      : '';
  const translationFlagged = lang !== 'en' && !hasTranslation;

  const missingAction =
    warn.level === ASK_DOCTOR_LABEL ||
    isUnclearValue(warn.action) ||
    isUnclearValue(warn.symptom);

  if (missingAction) {
    const askChoice = formatAskBeforeLeavingChoice(lang);
    const { choices } = shuffleThreeChoices(
      `drill-warn-missing-${warn.id}`,
      askChoice,
      copy.wrongGuessAction,
      copy.wrongIgnoreSleep
    );
    return {
      id: `drill-warn-${warn.id}`,
      kind: 'warning',
      targetLabel: warn.symptom,
      topicLabel: copy.topicGap,
      scenario: copy.warningMissingPrompt(displaySymptom),
      choices,
      correctIndex: null,
      correctAction: askChoice,
      explanation: copy.explainWarningMissing(displaySymptom),
      paperDoesNotSay: true,
      sourceLine,
      sourceLineTranslation,
      translationFlagged: lang !== 'en' && !tr?.symptom,
      askCategory: 'missing-warning-action',
      askQuestion: copy.askQuestionWarningMissing(warn.symptom),
    };
  }

  const wrongA =
    warn.level === 'emergency' ? copy.wrongWaitMorning : copy.wrongIgnoreWeek;
  const wrongB =
    warn.level === 'emergency' ? copy.wrongWaitNextVisit : copy.wrongIgnoreSleep;

  const { choices, primaryIndex } = shuffleThreeChoices(
    `drill-warn-${warn.id}`,
    displayAction,
    wrongA,
    wrongB
  );

  return {
    id: `drill-warn-${warn.id}`,
    kind: 'warning',
    targetLabel: `${warn.symptom} — ${warn.action}`,
    topicLabel: copy.topicWarning,
    scenario: copy.warningScenarioPrompt(displaySymptom),
    choices,
    correctIndex: primaryIndex,
    correctAction: displayAction,
    explanation: copy.explainWarningClear(displaySymptom, displayAction),
    paperDoesNotSay: false,
    sourceLine,
    sourceLineTranslation,
    translationFlagged,
    askCategory: 'clarification-needed',
    askQuestion: copy.askQuestionTranslationUnclear(warn.symptom),
  };
}

function buildMedicineSituation(
  med: Medication,
  lang: AppLanguage,
  translated: TranslatedPlan | null
): DrillSituation {
  const copy = DRILL_COPY[lang];
  const tr = translated?.medications[med.id];
  const sourceLine = (med.sourceLine ?? '').trim();

  // Preserve medicine name, dose, numbers, and timing EXACTLY as written
  const exactMedSummary = `${med.name} — ${med.dose} · ${med.timingLabel}`;
  const howToTakeDisplay = tr?.howToTake || med.howToTake;
  const sourceLineTranslation =
    lang !== 'en' && (tr?.howToTake || tr?.plainPurpose)
      ? `${med.name} ${med.dose} (${med.timingLabel}): ${tr.howToTake || tr.plainPurpose}`
      : '';
  const translationFlagged = lang !== 'en' && !tr?.howToTake && !tr?.plainPurpose;

  const hasMissingDetail =
    isUnclearValue(med.name) ||
    isUnclearValue(med.dose) ||
    isUnclearValue(med.timingLabel);

  if (hasMissingDetail) {
    const askChoice = formatAskBeforeLeavingChoice(lang);
    const { choices } = shuffleThreeChoices(
      `drill-med-missing-${med.id}`,
      askChoice,
      copy.wrongGuessDose,
      copy.wrongDoubleDose
    );
    return {
      id: `drill-med-${med.id}`,
      kind: 'medicine',
      targetLabel: exactMedSummary,
      topicLabel: copy.topicGap,
      scenario: copy.medMissingPrompt(med.name, med.dose),
      choices,
      correctIndex: null,
      correctAction: askChoice,
      explanation: copy.explainMedicineMissing(med.name),
      paperDoesNotSay: true,
      sourceLine,
      sourceLineTranslation,
      translationFlagged: false,
      askCategory: 'unclear-medicine',
      askQuestion: copy.askQuestionMedMissing(med.name, med.dose, med.timingLabel),
    };
  }

  const isAsNeeded = med.slots.includes('as-needed');
  const conciseHow =
    howToTakeDisplay &&
    howToTakeDisplay.toLowerCase() !== med.timingLabel.toLowerCase() &&
    howToTakeDisplay.toLowerCase() !== ASK_DOCTOR_LABEL.toLowerCase() &&
    howToTakeDisplay.length <= 120
      ? ` — ${howToTakeDisplay}`
      : '';

  const exactChoice = `${med.name} ${med.dose} (${med.timingLabel})${conciseHow}`;

  const { choices, primaryIndex } = shuffleThreeChoices(
    `drill-med-${med.id}`,
    exactChoice,
    copy.wrongDoubleDose,
    copy.wrongStopMedicine(med.name)
  );

  return {
    id: `drill-med-${med.id}`,
    kind: 'medicine',
    targetLabel: exactMedSummary,
    topicLabel: copy.topicMedicine,
    scenario: isAsNeeded
      ? copy.medClearAsNeededPrompt(med.name)
      : copy.medClearScheduledPrompt(med.name),
    choices,
    correctIndex: primaryIndex,
    correctAction: exactChoice,
    explanation: copy.explainMedicineClear(med.name, med.dose, med.timingLabel),
    paperDoesNotSay: false,
    sourceLine,
    sourceLineTranslation,
    translationFlagged,
    askCategory: 'clarification-needed',
    askQuestion: copy.askQuestionTranslationUnclear(exactMedSummary),
  };
}

function buildMissingWarningsGapSituation(lang: AppLanguage): DrillSituation {
  const copy = DRILL_COPY[lang];
  const askChoice = formatAskBeforeLeavingChoice(lang);
  const { choices } = shuffleThreeChoices(
    'drill-gap-no-warnings',
    askChoice,
    copy.wrongAssumeNoRisk,
    copy.wrongIgnoreSleep
  );
  return {
    id: 'drill-gap-no-warnings',
    kind: 'gap',
    targetLabel: 'Warning signs (missing on discharge paper)',
    topicLabel: copy.topicGap,
    scenario: copy.noWarningsGapPrompt,
    choices,
    correctIndex: null,
    correctAction: askChoice,
    explanation: copy.explainGapMissing,
    paperDoesNotSay: true,
    sourceLine: '',
    sourceLineTranslation: '',
    translationFlagged: false,
    askCategory: 'missing-warning-action',
    askQuestion: copy.askQuestionNoWarnings,
  };
}

function buildMissingMedicinesGapSituation(lang: AppLanguage): DrillSituation {
  const copy = DRILL_COPY[lang];
  const askChoice = formatAskBeforeLeavingChoice(lang);
  const { choices } = shuffleThreeChoices(
    'drill-gap-no-medicines',
    askChoice,
    copy.wrongGuessDose,
    copy.wrongWaitNextVisit
  );
  return {
    id: 'drill-gap-no-medicines',
    kind: 'gap',
    targetLabel: 'Home medicines (none listed on discharge paper)',
    topicLabel: copy.topicGap,
    scenario: copy.noMedicinesGapPrompt,
    choices,
    correctIndex: null,
    correctAction: askChoice,
    explanation: copy.explainGapMissing,
    paperDoesNotSay: true,
    sourceLine: '',
    sourceLineTranslation: '',
    translationFlagged: false,
    askCategory: 'unanswered-action',
    askQuestion: copy.askQuestionNoMedicines,
  };
}

function buildGeneralNightGapSituation(lang: AppLanguage): DrillSituation {
  const copy = DRILL_COPY[lang];
  const askChoice = formatAskBeforeLeavingChoice(lang);
  const { choices } = shuffleThreeChoices(
    'drill-gap-night-contact',
    askChoice,
    copy.wrongAssumeNoRisk,
    copy.wrongWaitMorning
  );
  return {
    id: 'drill-gap-night-contact',
    kind: 'gap',
    targetLabel: 'Night-time contact guidance (not written on paper)',
    topicLabel: copy.topicGap,
    scenario: copy.generalNightGapPrompt,
    choices,
    correctIndex: null,
    correctAction: askChoice,
    explanation: copy.explainGapMissing,
    paperDoesNotSay: true,
    sourceLine: '',
    sourceLineTranslation: '',
    translationFlagged: false,
    askCategory: 'unanswered-action',
    askQuestion: copy.askQuestionGeneralNightGap,
  };
}

/**
 * Collects every unclear medicine instruction and missing warning-sign action
 * explicitly present in the confirmed discharge summary, with exact source lines.
 */
export function collectUnclearItemsFromSummary(
  summary: DischargeSummary
): UnclearSummarySeed[] {
  const copy = DRILL_COPY.en;
  const items: UnclearSummarySeed[] = [];

  for (const med of summary.medications ?? []) {
    if (
      isUnclearValue(med.name) ||
      isUnclearValue(med.dose) ||
      isUnclearValue(med.timingLabel)
    ) {
      items.push({
        category: 'unclear-medicine',
        question: copy.askQuestionMedMissing(med.name, med.dose, med.timingLabel),
        sourceLine: (med.sourceLine ?? '').trim(),
      });
    }
  }

  for (const warn of summary.warningSigns ?? []) {
    if (
      warn.level === ASK_DOCTOR_LABEL ||
      isUnclearValue(warn.action) ||
      isUnclearValue(warn.symptom)
    ) {
      items.push({
        category: 'missing-warning-action',
        question: copy.askQuestionWarningMissing(warn.symptom),
        sourceLine: (warn.sourceLine ?? '').trim(),
      });
    }
  }

  return items;
}

/**
 * Builds exactly 3 short night-time (2 AM) practice situations strictly from
 * confirmed warning signs and medicines in the user's DischargeSummary.
 * Never invents medical advice or guessed correct answers when the paper is silent.
 */
export function buildTwoAmDrill(
  summary: DischargeSummary,
  lang: AppLanguage,
  translated: TranslatedPlan | null
): DrillSituation[] {
  const warnings = summary.warningSigns ?? [];
  const meds = summary.medications ?? [];

  if (warnings.length === 0 && meds.length === 0) {
    return [];
  }

  const situations: DrillSituation[] = [];
  const usedWarningIds = new Set<string>();
  const usedMedIds = new Set<string>();

  const unclearWarning = warnings.find(
    (w) => w.level === ASK_DOCTOR_LABEL || isUnclearValue(w.action)
  );
  const emergencyWarning = warnings.find(
    (w) => w.level === 'emergency' && !isUnclearValue(w.action)
  );
  const callDoctorWarning = warnings.find(
    (w) => w.level === 'call-doctor' && !isUnclearValue(w.action)
  );

  const unclearMed = meds.find(
    (m) =>
      isUnclearValue(m.name) ||
      isUnclearValue(m.dose) ||
      isUnclearValue(m.timingLabel)
  );
  const nightOrPrnMed = meds.find(
    (m) =>
      (m.slots.includes('as-needed') || m.slots.includes('evening')) &&
      !isUnclearValue(m.dose) &&
      !isUnclearValue(m.timingLabel)
  );

  const pickWarning = (preferred?: WarningSign): WarningSign | undefined => {
    if (preferred && !usedWarningIds.has(preferred.id)) {
      usedWarningIds.add(preferred.id);
      return preferred;
    }
    const next = warnings.find((w) => !usedWarningIds.has(w.id));
    if (next) {
      usedWarningIds.add(next.id);
      return next;
    }
    return undefined;
  };

  const pickMed = (preferred?: Medication): Medication | undefined => {
    if (preferred && !usedMedIds.has(preferred.id)) {
      usedMedIds.add(preferred.id);
      return preferred;
    }
    const next = meds.find((m) => !usedMedIds.has(m.id));
    if (next) {
      usedMedIds.add(next.id);
      return next;
    }
    return undefined;
  };

  // Situation 1: Primary warning sign at 2 AM (or truthful missing-warnings gap)
  const firstWarning = pickWarning(emergencyWarning ?? callDoctorWarning ?? unclearWarning);
  if (firstWarning) {
    situations.push(buildWarningSituation(firstWarning, lang, translated));
  } else {
    situations.push(buildMissingWarningsGapSituation(lang));
  }

  // Situation 2: Prescribed medicine check at 2 AM (surfaces unclear medicine if present)
  const firstMed = pickMed(unclearMed ?? nightOrPrnMed);
  if (firstMed) {
    situations.push(buildMedicineSituation(firstMed, lang, translated));
  } else {
    situations.push(buildMissingMedicinesGapSituation(lang));
  }

  // Situation 3: Unclear warning if present, else 2nd distinct warning, else 2nd med, else truthful night-contact gap
  const secondWarning = pickWarning(unclearWarning ?? callDoctorWarning ?? emergencyWarning);
  if (secondWarning) {
    situations.push(buildWarningSituation(secondWarning, lang, translated));
  } else {
    const secondMed = pickMed(nightOrPrnMed);
    if (secondMed) {
      situations.push(buildMedicineSituation(secondMed, lang, translated));
    } else {
      situations.push(buildGeneralNightGapSituation(lang));
    }
  }

  return situations.slice(0, 3);
}
