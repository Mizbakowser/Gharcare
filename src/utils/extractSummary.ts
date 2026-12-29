import { auth } from '../firebase';
import {
  ASK_DOCTOR_LABEL,
  type DailyTask,
  type DischargeSummary,
  type ExtractionDraft,
  type Medication,
  type TimeSlot,
} from '../types/gharcare';
import { buildConfirmedQuizQuestions } from './quizBuilder';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export async function requestServerExtraction(params: {
  text: string;
  file?: File | null;
}): Promise<ExtractionDraft> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first to extract discharge instructions.');
  }

  const idToken = await user.getIdToken();
  const payload: {
    text?: string;
    file?: { name: string; mimeType: string; dataBase64: string };
  } = {};

  if (params.text.trim()) {
    payload.text = params.text.trim().slice(0, 100000);
  }

  if (params.file) {
    const mime = params.file.type;
    const isSupportedBinary =
      mime === 'application/pdf' ||
      mime === 'image/jpeg' ||
      mime === 'image/png' ||
      mime === 'image/webp' ||
      /\.(pdf|jpe?g|png|webp)$/i.test(params.file.name);

    if (isSupportedBinary) {
      const resolvedMime =
        mime ||
        (params.file.name.toLowerCase().endsWith('.pdf')
          ? 'application/pdf'
          : params.file.name.toLowerCase().endsWith('.png')
          ? 'image/png'
          : params.file.name.toLowerCase().endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg');

      const dataBase64 = await fileToBase64(params.file);
      payload.file = {
        name: params.file.name.slice(0, 180),
        mimeType: resolvedMime,
        dataBase64,
      };
    }
  }

  const response = await fetch('/api/extract-summary', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<ExtractionDraft> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || 'Could not extract details from this summary. Please try again.'
    );
  }

  return {
    medicines: Array.isArray(data.medicines) ? data.medicines : [],
    followUps: Array.isArray(data.followUps) ? data.followUps : [],
    restrictions: Array.isArray(data.restrictions) ? data.restrictions : [],
    warningSigns: Array.isArray(data.warningSigns) ? data.warningSigns : [],
  };
}

function inferSlotsFromTiming(timing: string): TimeSlot[] {
  const lower = timing.toLowerCase();
  if (lower.includes('ask your doctor')) return ['as-needed'];
  if (/prn|as needed|when needed|only if/.test(lower)) return ['as-needed'];
  if (/twice|bid|q12h|morning.*evening|2 times/.test(lower)) return ['morning', 'evening'];
  if (/three times|tid|q8h|3 times/.test(lower)) return ['morning', 'afternoon', 'evening'];
  if (/bedtime|night|evening|qhs|\bhs\b/.test(lower)) return ['evening'];
  if (/afternoon|noon|lunch/.test(lower)) return ['afternoon'];
  return ['morning'];
}

export function buildSummaryFromDraft(
  draft: ExtractionDraft,
  rawText: string,
  meta: {
    fileName?: string;
    fileSizeBytes?: number;
    mimeType?: string;
    imagePreviewDataUrl?: string;
  }
): DischargeSummary {
  const cleanField = (val: string) => {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : ASK_DOCTOR_LABEL;
  };

  const medications: Medication[] = draft.medicines.map((m, idx) => {
    const name = cleanField(m.name);
    const dose = cleanField(m.dose);
    const timing = cleanField(m.timing);
    const sourceLine = cleanField(m.sourceLine);
    const needsCheck =
      name === ASK_DOCTOR_LABEL ||
      dose === ASK_DOCTOR_LABEL ||
      timing === ASK_DOCTOR_LABEL;

    return {
      id: `med-rev-${idx + 1}`,
      name,
      dose,
      plainPurpose: 'Verify exact purpose with your doctor or pharmacist.',
      howToTake: `${dose} · ${timing}`,
      timingLabel: timing,
      slots: inferSlotsFromTiming(timing),
      duration: 'Confirm with your doctor or bottle label.',
      status: needsCheck ? 'new' : 'continued',
      statusLabel: needsCheck ? ASK_DOCTOR_LABEL : 'Confirmed from summary',
      caution: needsCheck
        ? 'One or more details were unclear or missing in the summary. Please confirm with your doctor or pharmacist.'
        : undefined,
      sourceLine,
    };
  });

  const dailyTasks: DailyTask[] = medications.slice(0, 20).map((med) => ({
    id: `task-${med.id}`,
    title: med.name,
    detail: `${med.dose} · ${med.timingLabel}`,
    slot: med.slots[0],
    category: 'medicine',
  }));

  const followUps = draft.followUps.map((f, idx) => {
    const when = cleanField(f.dateOrTimeframe);
    const provider = cleanField(f.providerOrClinic);
    const notes = cleanField(f.notes);
    const sourceLine = cleanField(f.sourceLine);
    return {
      id: `fu-rev-${idx + 1}`,
      provider,
      specialty: 'Follow-up visit',
      when,
      location: notes === ASK_DOCTOR_LABEL ? ASK_DOCTOR_LABEL : notes,
      whatToBring: ['Original discharge summary', 'All current medicine bottles'],
      questionsToAsk: [],
      sourceLine,
    };
  });

  const restrictions = draft.restrictions.map((r, idx) => ({
    id: `res-rev-${idx + 1}`,
    instruction: cleanField(r.instruction),
    sourceLine: cleanField(r.sourceLine),
  }));

  const warningSigns = draft.warningSigns.map((w, idx) => ({
    id: `warn-rev-${idx + 1}`,
    symptom: cleanField(w.sign),
    action: cleanField(w.action),
    level: w.level,
    sourceLine: cleanField(w.sourceLine),
  }));

  const strippedFileName = meta.fileName
    ? meta.fileName.replace(/\.(pdf|png|jpe?g|webp|txt|md)$/i, '').trim().slice(0, 80)
    : '';
  const summaryName = strippedFileName || 'Confirmed Discharge Summary';

  const summary: DischargeSummary = {
    id: `confirmed_${Date.now()}`,
    isSample: false,
    patientName: summaryName,
    ageOrNote: 'Confirmed after review · Saved to Firestore',
    hospitalName: 'From uploaded summary',
    dischargeDate: new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    reasonForStay: 'Reviewed discharge instructions',
    plainOverview: `You reviewed and confirmed ${medications.length} medicine${medications.length === 1 ? '' : 's'}, ${followUps.length} follow-up note${followUps.length === 1 ? '' : 's'}, ${restrictions.length} restriction${restrictions.length === 1 ? '' : 's'}, and ${warningSigns.length} warning sign${warningSigns.length === 1 ? '' : 's'}. Every item shows its exact source line from your summary.`,
    rawText: rawText.slice(0, 100000) || `Uploaded file: ${meta.fileName || 'Discharge summary'}`,
    medications,
    dailyTasks,
    followUps,
    warningSigns,
    glossary: [],
    quizQuestions: [],
    dietAndActivity: restrictions.map((r) => r.instruction),
    restrictions,
    contacts: [],
    shiftChecklist: [
      {
        id: 'shift-rev-1',
        label: 'Confirm any items marked "Ask your doctor"',
        detail: 'Check with your clinic or pharmacist before giving unclear doses.',
      },
      {
        id: 'shift-rev-2',
        label: 'Match medicine labels with the confirmed Care Plan',
        detail: 'Verify exact name, dose, and timing on each bottle.',
      },
    ],
  };

  summary.quizQuestions = buildConfirmedQuizQuestions(summary);
  return summary;
}
