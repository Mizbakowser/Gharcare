import { auth } from '../firebase';
import { SAMPLE_DISCHARGE_SUMMARY } from '../data/sampleSummary';
import { SAMPLE_TRANSLATIONS } from '../data/sampleTranslations';
import type { DischargeSummary } from '../types/gharcare';
import type { AppLanguage } from './i18n';
import { loadFromStorage, saveToStorage } from './storage';

export interface TranslatedMedication {
  id: string;
  plainPurpose: string;
  howToTake: string;
  timingLabel: string;
  duration: string;
  caution: string;
}

export interface TranslatedTask {
  id: string;
  title: string;
  detail: string;
}

export interface TranslatedRestriction {
  id: string;
  instruction: string;
}

export interface TranslatedWarningSign {
  id: string;
  symptom: string;
  action: string;
}

export interface TranslatedFollowUp {
  id: string;
  when: string;
  location: string;
  whatToBring: string[];
}

export interface TranslatedPlan {
  plainOverview: string;
  medications: Record<string, TranslatedMedication>;
  dailyTasks: Record<string, TranslatedTask>;
  restrictions: Record<string, TranslatedRestriction>;
  warningSigns: Record<string, TranslatedWarningSign>;
  followUps: Record<string, TranslatedFollowUp>;
}

interface RawTranslatedResponse {
  plainOverview?: string;
  medications?: TranslatedMedication[];
  dailyTasks?: TranslatedTask[];
  restrictions?: TranslatedRestriction[];
  warningSigns?: TranslatedWarningSign[];
  followUps?: TranslatedFollowUp[];
}

const inFlightRequests = new Map<string, Promise<TranslatedPlan>>();

function cacheKey(summary: DischargeSummary, lang: Exclude<AppLanguage, 'en'>): string {
  const stamp = `${summary.medications.length}-${summary.dailyTasks.length}-${summary.restrictions?.length ?? 0}-${summary.warningSigns.length}-${summary.followUps.length}`;
  return `gharcare_tr_v2_${summary.id}_${stamp}_${lang}`;
}

export function getCachedTranslation(
  summary: DischargeSummary,
  lang: AppLanguage
): TranslatedPlan | null {
  if (lang === 'en') return null;

  // Built-in instant translations for the sample discharge summary (0 API calls)
  if (summary.isSample || summary.id === SAMPLE_DISCHARGE_SUMMARY.id) {
    return SAMPLE_TRANSLATIONS[lang];
  }

  const cached = loadFromStorage<TranslatedPlan | null>(cacheKey(summary, lang), null);
  if (!cached || typeof cached.plainOverview !== 'string') return null;
  return cached;
}

function mapById<T extends { id: string }>(arr: unknown): Record<string, T> {
  const result: Record<string, T> = {};
  if (!Array.isArray(arr)) return result;
  for (const item of arr) {
    if (item && typeof item === 'object' && 'id' in item) {
      const typed = item as T;
      if (typeof typed.id === 'string' && typed.id) {
        result[typed.id] = typed;
      }
    }
  }
  return result;
}

export async function translateCarePlan(
  summary: DischargeSummary,
  lang: Exclude<AppLanguage, 'en'>
): Promise<TranslatedPlan> {
  const cached = getCachedTranslation(summary, lang);
  if (cached) return cached;

  const key = cacheKey(summary, lang);
  const existingPromise = inFlightRequests.get(key);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const user = auth.currentUser;
    if (user) {
      try {
        const idToken = await user.getIdToken();
        if (idToken) headers.Authorization = `Bearer ${idToken}`;
      } catch {
        // Proceed with optional auth if token refresh fails
      }
    }

    const response = await fetch('/api/translate-plan', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        targetLang: lang,
        content: {
          plainOverview: (summary.plainOverview || '').slice(0, 2000),
          medications: summary.medications.slice(0, 40).map((m) => ({
            id: (m.id || '').slice(0, 128),
            name: (m.name || '').slice(0, 200),
            dose: (m.dose || '').slice(0, 200),
            plainPurpose: (m.plainPurpose || '').slice(0, 300),
            howToTake: (m.howToTake || '').slice(0, 300),
            timingLabel: (m.timingLabel || '').slice(0, 200),
            duration: (m.duration || '').slice(0, 300),
            caution: (m.caution || '').slice(0, 350),
          })),
          dailyTasks: summary.dailyTasks.slice(0, 40).map((t) => ({
            id: (t.id || '').slice(0, 128),
            title: (t.title || '').slice(0, 240),
            detail: (t.detail || '').slice(0, 300),
          })),
          restrictions: (summary.restrictions ?? []).slice(0, 25).map((r) => ({
            id: (r.id || '').slice(0, 128),
            instruction: (r.instruction || '').slice(0, 400),
          })),
          warningSigns: summary.warningSigns.slice(0, 30).map((w) => ({
            id: (w.id || '').slice(0, 128),
            symptom: (w.symptom || '').slice(0, 300),
            action: (w.action || '').slice(0, 300),
          })),
          followUps: summary.followUps.slice(0, 15).map((f) => ({
            id: (f.id || '').slice(0, 128),
            when: (f.when || '').slice(0, 200),
            location: (f.location || '').slice(0, 240),
            whatToBring: (f.whatToBring || []).slice(0, 10).map((item) => item.slice(0, 200)),
          })),
        },
      }),
    });

    const data = (await response.json().catch(() => ({}))) as RawTranslatedResponse & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(data.error || 'Could not translate Care Plan instructions.');
    }

    const normalized: TranslatedPlan = {
      plainOverview:
        typeof data.plainOverview === 'string'
          ? data.plainOverview
          : summary.plainOverview,
      medications: mapById<TranslatedMedication>(data.medications),
      dailyTasks: mapById<TranslatedTask>(data.dailyTasks),
      restrictions: mapById<TranslatedRestriction>(data.restrictions),
      warningSigns: mapById<TranslatedWarningSign>(data.warningSigns),
      followUps: mapById<TranslatedFollowUp>(data.followUps),
    };

    saveToStorage(key, normalized);
    return normalized;
  })();

  inFlightRequests.set(key, task);
  try {
    return await task;
  } finally {
    inFlightRequests.delete(key);
  }
}
