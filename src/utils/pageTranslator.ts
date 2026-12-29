import { auth } from '../firebase';

export type TargetTranslationLang = 'te' | 'hi';

const CACHE_PREFIX = 'gharcare_uitr_v2_';
const MAX_LOCAL_CACHE_ENTRIES = 1600;
const BATCH_CHUNK_SIZE = 55;

const memoryCaches: Record<TargetTranslationLang, Map<string, string>> = {
  te: new Map(),
  hi: new Map(),
};

const loadedFromStorage: Record<TargetTranslationLang, boolean> = {
  te: false,
  hi: false,
};

const inFlightStrings: Record<TargetTranslationLang, Map<string, Promise<string>>> = {
  te: new Map(),
  hi: new Map(),
};

function ensureStorageHydrated(lang: TargetTranslationLang): Map<string, string> {
  const map = memoryCaches[lang];
  if (loadedFromStorage[lang]) return map;
  loadedFromStorage[lang] = true;
  if (typeof window === 'undefined') return map;

  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${lang}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        for (const [key, val] of Object.entries(parsed)) {
          if (typeof val === 'string' && val.trim().length > 0) {
            map.set(key, val);
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return map;
}

let persistTimers: Record<TargetTranslationLang, number | null> = {
  te: null,
  hi: null,
};

function schedulePersistCache(lang: TargetTranslationLang) {
  if (typeof window === 'undefined') return;
  if (persistTimers[lang] !== null) return;
  persistTimers[lang] = window.setTimeout(() => {
    persistTimers[lang] = null;
    try {
      const map = memoryCaches[lang];
      // Trim oldest entries if over limit
      while (map.size > MAX_LOCAL_CACHE_ENTRIES) {
        const firstKey = map.keys().next().value;
        if (firstKey === undefined) break;
        map.delete(firstKey);
      }
      const obj: Record<string, string> = {};
      for (const [k, v] of map.entries()) {
        obj[k] = v;
      }
      window.localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(obj));
    } catch {
      // Ignore storage quota errors
    }
  }, 450);
}

const SKIP_EXACT = new Set([
  'GharCare',
  'English',
  'తెలుగు',
  'हिन्दी',
  'A',
  'A+',
  'A++',
  '108',
  'ORS',
  'AM',
  'PM',
  'PDF',
  'PNG',
  'JPG',
  'JPEG',
  'WEBP',
  'JSON',
]);

// Matches pure numbers, times ("8:00 AM"), doses ("500 mg", "1.5–2 L", "100.4°F"), phone numbers, dates like "040-5550101"
const PURE_NUMERIC_OR_SYMBOL_RE =
  /^[\s0-9.,:;!?/\\\-–—+×•·°%()[\]{}'"#@&*_=<>|₹$€£]+$/;
const PURE_TIME_OR_UNIT_RE =
  /^[\s0-9.,:\-–—+/]+(?:am|pm|mg|mcg|ml|l|g|kg|hr|hrs|h|m|s|min|mins|sec|°f|°c|%|x)?\s*$/i;
const EMAIL_OR_URL_RE = /^(?:https?:\/\/|mailto:|tel:|[^\s@]+@[^\s@]+\.[^\s@]+)$/i;

/**
 * Determines whether a visible UI string needs meaning translation into `targetLang`.
 * Returns false for symbols, numbers, already-native Telugu/Hindi strings, brand names, and URLs.
 */
export function shouldTranslateText(raw: string, targetLang: TargetTranslationLang): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 2) return false;
  if (SKIP_EXACT.has(trimmed)) return false;
  if (PURE_NUMERIC_OR_SYMBOL_RE.test(trimmed)) return false;
  if (PURE_TIME_OR_UNIT_RE.test(trimmed)) return false;
  if (EMAIL_OR_URL_RE.test(trimmed)) return false;

  // Must contain at least two Latin letters to warrant translating from English
  const latinMatches = trimmed.match(/[A-Za-z]/g) ?? [];
  if (latinMatches.length < 2) return false;

  // Check if string is already predominantly in the target script with no multi-word English prose
  const targetChars =
    targetLang === 'te'
      ? (trimmed.match(/[\u0C00-\u0C7F]/g) ?? []).length
      : (trimmed.match(/[\u0900-\u097F]/g) ?? []).length;

  const totalLetters = targetChars + latinMatches.length;
  if (totalLetters > 0 && targetChars / totalLetters >= 0.72) {
    // Allow keeping strings that already have native Telugu/Hindi + just a drug name or "GharCare"
    const cleaned = trimmed.replace(/\bGharCare\b/gi, '');
    const multiWordEnglish = cleaned.match(/[A-Za-z]{3,}(?:\s+[A-Za-z]{2,}){1,}/g) ?? [];
    if (multiWordEnglish.length === 0) {
      return false;
    }
  }

  return true;
}

export function getCachedTranslation(
  text: string,
  lang: TargetTranslationLang
): string | undefined {
  const cache = ensureStorageHydrated(lang);
  return cache.get(text);
}

async function fetchBatchFromServer(
  texts: string[],
  targetLang: TargetTranslationLang
): Promise<string[]> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const user = auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // Guest / fallback without auth header is supported by server
    }
  }

  const response = await fetch('/api/translate-texts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      texts,
      targetLang,
    }),
  });

  if (!response.ok) {
    throw new Error(`Translation request failed (${response.status})`);
  }

  const data = (await response.json()) as { translations?: unknown };
  if (!Array.isArray(data.translations)) {
    throw new Error('Invalid translation response');
  }

  return texts.map((orig, idx) => {
    const candidate = data.translations && (data.translations as unknown[])[idx];
    return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate : orig;
  });
}

/**
 * Translates an array of unique strings into pure native Telugu or Hindi.
 * Uses localStorage + in-memory caching and deduplicates in-flight requests.
 */
export async function translateStringsBatch(
  inputs: string[],
  targetLang: TargetTranslationLang
): Promise<Map<string, string>> {
  const cache = ensureStorageHydrated(targetLang);
  const inFlight = inFlightStrings[targetLang];
  const result = new Map<string, string>();

  const uniqueInputs = Array.from(new Set(inputs.filter((s) => s.trim().length > 0)));
  const pendingPromises: Array<{ key: string; promise: Promise<string> }> = [];
  const toFetch: string[] = [];

  for (const text of uniqueInputs) {
    const cached = cache.get(text);
    if (cached !== undefined) {
      result.set(text, cached);
      continue;
    }
    const existingFlight = inFlight.get(text);
    if (existingFlight) {
      pendingPromises.push({ key: text, promise: existingFlight });
      continue;
    }
    toFetch.push(text);
  }

  if (toFetch.length > 0) {
    const chunks: string[][] = [];
    for (let i = 0; i < toFetch.length; i += BATCH_CHUNK_SIZE) {
      chunks.push(toFetch.slice(i, i + BATCH_CHUNK_SIZE));
    }

    const chunkPromises = chunks.map(async (chunk) => {
      let resolvers: Array<(val: string) => void> = [];
      chunk.forEach((item) => {
        const p = new Promise<string>((resolve) => {
          resolvers.push(resolve);
        });
        inFlight.set(item, p);
      });

      try {
        const translatedList = await fetchBatchFromServer(chunk, targetLang);
        chunk.forEach((orig, idx) => {
          const translated = translatedList[idx] ?? orig;
          cache.set(orig, translated);
          result.set(orig, translated);
          inFlight.delete(orig);
          resolvers[idx]?.(translated);
        });
        schedulePersistCache(targetLang);
      } catch {
        chunk.forEach((orig, idx) => {
          result.set(orig, orig);
          inFlight.delete(orig);
          resolvers[idx]?.(orig);
        });
      }
    });

    await Promise.all(chunkPromises);
  }

  if (pendingPromises.length > 0) {
    const resolved = await Promise.all(
      pendingPromises.map(async ({ key, promise }) => ({
        key,
        val: await promise,
      }))
    );
    for (const { key, val } of resolved) {
      result.set(key, val);
    }
  }

  return result;
}
