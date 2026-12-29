import {
  ASK_DOCTOR_LABEL,
  type DischargeSummary,
  type QuizQuestion,
} from '../types/gharcare';

const MAX_QUIZ_QUESTIONS = 5;

function stableHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function buildShuffledOptions(
  seed: string,
  correctOption: string,
  wrongOptions: string[]
): { options: string[]; correctIndex: number } {
  const uniqueWrongs: string[] = [];
  const seen = new Set<string>([correctOption.trim().toLowerCase()]);

  for (const w of wrongOptions) {
    const trimmed = w.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueWrongs.push(trimmed);
    if (uniqueWrongs.length >= 3) break;
  }

  const combined = [correctOption.trim(), ...uniqueWrongs];
  const n = combined.length;
  const startOffset = stableHash(seed) % n;

  // Deterministic rotation/permutation so the correct answer is not always A
  const options = new Array<string>(n);
  let correctIndex = 0;
  for (let i = 0; i < n; i += 1) {
    const targetIdx = (i + startOffset) % n;
    options[targetIdx] = combined[i];
    if (i === 0) correctIndex = targetIdx;
  }

  return { options, correctIndex };
}

function resolveSourceLine(itemSource: string | undefined, fallback?: string): string {
  const trimmed = (itemSource ?? '').trim();
  if (trimmed.length > 0) return trimmed;
  const fb = (fallback ?? '').trim();
  return fb.length > 0 ? fb : ASK_DOCTOR_LABEL;
}

/**
 * Builds 3 to 5 quiz questions strictly from confirmed items in the DischargeSummary.
 * Never adds, guesses, or invents medical instructions.
 * Every question carries the exact confirmed instruction and verbatim sourceLine.
 */
export function buildConfirmedQuizQuestions(
  summary: DischargeSummary
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];

  const meds = summary.medications ?? [];
  const followUps = summary.followUps ?? [];
  const restrictions = summary.restrictions ?? [];
  const warnings = summary.warningSigns ?? [];

  const emergencyWarn = warnings.find((w) => w.level === 'emergency');
  const callDoctorWarn = warnings.find((w) => w.level === 'call-doctor');
  const primaryWarn = emergencyWarn ?? callDoctorWarn ?? warnings[0];
  const secondaryWarn =
    warnings.find((w) => w.id !== primaryWarn?.id && w.level !== primaryWarn?.level) ??
    warnings.find((w) => w.id !== primaryWarn?.id);

  // Helper: create a grounded question from a confirmed medicine
  const makeMedQuestion = (idx: number): QuizQuestion | null => {
    const med = meds[idx];
    if (!med) return null;

    const sourceLine = resolveSourceLine(med.sourceLine);
    const hasUnclear =
      med.name === ASK_DOCTOR_LABEL ||
      med.dose === ASK_DOCTOR_LABEL ||
      med.timingLabel === ASK_DOCTOR_LABEL;

    if (hasUnclear) {
      const correctOption = 'Ask your doctor or pharmacist before taking it';
      const { options, correctIndex } = buildShuffledOptions(
        `med-${med.id}`,
        correctOption,
        [
          'Guess a dose based on what feels right',
          'Take double the amount to be safe',
          'Skip asking your care team completely',
        ]
      );
      return {
        id: `quiz-med-${med.id}`,
        topic: 'Medicine check',
        question: `Some details for ${med.name} are unclear or missing ("${ASK_DOCTOR_LABEL}"). What should you do?`,
        options,
        correctIndex,
        correctInstruction: `${med.name}: ${med.dose} · ${med.timingLabel} (${ASK_DOCTOR_LABEL})`,
        sourceLine,
        explanation:
          'When a medicine detail is marked "Ask your doctor", always confirm it directly with your doctor or pharmacist before acting on it.',
      };
    }

    const correctOption = `${med.dose} · ${med.timingLabel}`;
    const otherMedOptions = meds
      .filter((m) => m.id !== med.id && m.dose !== ASK_DOCTOR_LABEL && m.timingLabel !== ASK_DOCTOR_LABEL)
      .map((m) => `${m.dose} · ${m.timingLabel}`);

    const safeSafetyWrongs = [
      'Double the dose without checking with your doctor',
      'Stop taking it without speaking to your doctor',
      'Take it only once a month',
    ];

    const { options, correctIndex } = buildShuffledOptions(
      `med-${med.id}`,
      correctOption,
      [...otherMedOptions.slice(0, 1), ...safeSafetyWrongs]
    );

    return {
      id: `quiz-med-${med.id}`,
      topic: 'Medicine check',
      question: `According to your confirmed Care Plan, what is the instruction for ${med.name}?`,
      options,
      correctIndex,
      correctInstruction: `${med.name}: ${med.dose} · ${med.timingLabel}`,
      sourceLine,
      explanation: `Confirmed instruction: ${med.name} — ${med.dose}, ${med.timingLabel}.`,
    };
  };

  // Helper: create a grounded question from a confirmed warning sign
  const makeWarningQuestion = (
    warn: DischargeSummary['warningSigns'][number] | undefined,
    idSuffix: string
  ): QuizQuestion | null => {
    if (!warn) return null;
    const sourceLine = resolveSourceLine(warn.sourceLine);

    if (warn.level === 'Ask your doctor') {
      const correctOption = 'Ask your doctor or care team to clarify what action to take';
      const { options, correctIndex } = buildShuffledOptions(
        `warn-${warn.id}-${idSuffix}`,
        correctOption,
        [
          'Ignore it completely',
          'Wait a full month without telling anyone',
          'Change your medicines yourself',
        ]
      );
      return {
        id: `quiz-warn-${warn.id}`,
        topic: 'Warning sign',
        question: `Your summary lists "${warn.symptom}" as unclear. What should you do?`,
        options,
        correctIndex,
        correctInstruction: `${warn.symptom} — ${ASK_DOCTOR_LABEL}`,
        sourceLine,
        explanation:
          'When a warning sign is unclear in the discharge summary, confirm directly with your doctor or care team.',
      };
    }

    const correctOption =
      warn.level === 'emergency'
        ? 'Get emergency medical care immediately'
        : 'Call your doctor the same day';

    const wrongOptions =
      warn.level === 'emergency'
        ? [
            'Wait until your next routine follow-up visit',
            'Ignore it and go back to sleep',
            'Double your usual home medicines instead',
          ]
        : [
            'Wait a few weeks without calling anyone',
            'Ignore it unless it lasts a month',
            'Stop all medicines without asking your doctor',
          ];

    const { options, correctIndex } = buildShuffledOptions(
      `warn-${warn.id}-${idSuffix}`,
      correctOption,
      wrongOptions
    );

    return {
      id: `quiz-warn-${warn.id}`,
      topic: warn.level === 'emergency' ? 'Emergency sign' : 'Warning sign',
      question: `If you notice "${warn.symptom}", what does your confirmed summary say to do?`,
      options,
      correctIndex,
      correctInstruction: `${warn.symptom} — ${warn.action}`,
      sourceLine,
      explanation: `Confirmed instruction: ${warn.action}`,
    };
  };

  // Helper: create a grounded question from a confirmed follow-up visit
  const makeFollowUpQuestion = (idx: number): QuizQuestion | null => {
    const fu = followUps[idx];
    if (!fu) return null;
    const sourceLine = resolveSourceLine(fu.sourceLine);

    const hasUnclear =
      fu.when === ASK_DOCTOR_LABEL || fu.provider === ASK_DOCTOR_LABEL;

    if (hasUnclear) {
      const correctOption = 'Ask your doctor or clinic to confirm the date and provider';
      const { options, correctIndex } = buildShuffledOptions(
        `fu-${fu.id}`,
        correctOption,
        [
          'Assume no follow-up visit is needed',
          'Pick a random date six months later',
          'Skip contacting the clinic',
        ]
      );
      return {
        id: `quiz-fu-${fu.id}`,
        topic: 'Follow-up visit',
        question: 'A follow-up detail is missing or marked "Ask your doctor". What should you do?',
        options,
        correctIndex,
        correctInstruction: `${fu.provider} — ${fu.when}`,
        sourceLine,
        explanation:
          'Check directly with the hospital or clinic whenever a follow-up date or doctor name is marked "Ask your doctor".',
      };
    }

    const correctOption = `${fu.when} (${fu.provider})`;
    const { options, correctIndex } = buildShuffledOptions(
      `fu-${fu.id}`,
      correctOption,
      [
        'No follow-up visit is ever needed',
        'Wait 1 year before calling any clinic',
        'Cancel the appointment without telling your doctor',
      ]
    );

    return {
      id: `quiz-fu-${fu.id}`,
      topic: 'Follow-up visit',
      question: 'When and with whom is your confirmed follow-up visit?',
      options,
      correctIndex,
      correctInstruction: `${fu.provider} — ${fu.when}`,
      sourceLine,
      explanation: `Confirmed follow-up: ${fu.when} with ${fu.provider}.`,
    };
  };

  // Helper: create a grounded question from a confirmed restriction
  const makeRestrictionQuestion = (idx: number): QuizQuestion | null => {
    const res = restrictions[idx];
    if (!res) return null;
    const sourceLine = resolveSourceLine(res.sourceLine);
    const correctOption = res.instruction;

    const { options, correctIndex } = buildShuffledOptions(
      `res-${res.id}`,
      correctOption,
      [
        'You do not need to follow any restrictions at home',
        'Ignore this instruction if you feel fine today',
        'Do the opposite without asking your doctor',
      ]
    );

    return {
      id: `quiz-res-${res.id}`,
      topic: 'Restriction & care',
      question: 'Which instruction is confirmed in your discharge summary?',
      options,
      correctIndex,
      correctInstruction: res.instruction,
      sourceLine,
      explanation: `Confirmed instruction: ${res.instruction}`,
    };
  };

  // Build up to 5 diverse questions strictly from confirmed items
  const candidates: Array<QuizQuestion | null> = [
    makeMedQuestion(0),
    makeWarningQuestion(primaryWarn, 'primary'),
    makeFollowUpQuestion(0),
    makeRestrictionQuestion(0),
    makeMedQuestion(1),
    makeWarningQuestion(secondaryWarn, 'secondary'),
    makeMedQuestion(2),
    makeRestrictionQuestion(1),
  ];

  const seenIds = new Set<string>();
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (seenIds.has(candidate.id)) continue;
    seenIds.add(candidate.id);
    questions.push(candidate);
    if (questions.length >= MAX_QUIZ_QUESTIONS) break;
  }

  return questions;
}
