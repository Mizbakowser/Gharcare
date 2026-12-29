import { useEffect, useRef } from 'react';
import type { AppLanguage } from '../utils/i18n';
import {
  getCachedTranslation,
  shouldTranslateText,
  translateStringsBatch,
  type TargetTranslationLang,
} from '../utils/pageTranslator';

interface PageAutoTranslatorProps {
  language: AppLanguage;
  routeKey: string;
  onTranslatingChange?: (busy: boolean) => void;
}

interface TrackedTextState {
  en: string;
  appliedLang: AppLanguage;
  appliedValue: string;
}

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'CODE',
  'PRE',
  'SVG',
  'PATH',
  'TITLE',
]);

function isExcludedElement(el: Element | null): boolean {
  if (!el) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  return Boolean(el.closest('[data-no-translate="true"]'));
}

function splitWhitespace(raw: string): { lead: string; core: string; trail: string } {
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return { lead: '', core: raw, trail: '' };
  return { lead: match[1], core: match[2], trail: match[3] };
}

/**
 * React-safe live whole-page translator.
 * Updates DOM Text.nodeValue and input/textarea placeholders in place (never mutating element hierarchy)
 * so every page, modal, drawer, and dynamic instruction renders cleanly in pure native Telugu or Hindi
 * and restores immediately to English when switched back.
 */
export function PageAutoTranslator({
  language,
  routeKey,
  onTranslatingChange,
}: PageAutoTranslatorProps) {
  const textMapRef = useRef<WeakMap<Text, TrackedTextState>>(new WeakMap());
  const placeholderMapRef = useRef<
    WeakMap<HTMLInputElement | HTMLTextAreaElement, TrackedTextState>
  >(new WeakMap());
  const onTranslatingRef = useRef(onTranslatingChange);
  onTranslatingRef.current = onTranslatingChange;

  useEffect(() => {
    const root = document.getElementById('root') || document.body;
    if (!root) return;

    const textMap = textMapRef.current;
    const placeholderMap = placeholderMapRef.current;

    let cancelled = false;
    let applyingMutations = false;
    let debounceTimer: number | null = null;
    let activeRequests = 0;

    const setBusy = (delta: number) => {
      activeRequests = Math.max(0, activeRequests + delta);
      if (!cancelled) {
        onTranslatingRef.current?.(activeRequests > 0);
      }
    };

    const restoreToEnglish = () => {
      applyingMutations = true;
      try {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode() as Text | null;
        while (node) {
          const tracked = textMap.get(node);
          if (tracked && node.nodeValue === tracked.appliedValue) {
            node.nodeValue = tracked.en;
            tracked.appliedLang = 'en';
            tracked.appliedValue = tracked.en;
          }
          node = walker.nextNode() as Text | null;
        }

        const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          'input[placeholder], textarea[placeholder]'
        );
        fields.forEach((field) => {
          const tracked = placeholderMap.get(field);
          if (tracked && field.placeholder === tracked.appliedValue) {
            field.placeholder = tracked.en;
            tracked.appliedLang = 'en';
            tracked.appliedValue = tracked.en;
          }
        });
      } finally {
        applyingMutations = false;
      }
    };

    if (language === 'en') {
      restoreToEnglish();
      onTranslatingRef.current?.(false);
      return;
    }

    const targetLang: TargetTranslationLang = language;

    const scanAndTranslate = async () => {
      if (cancelled) return;

      const textTargets: Array<{
        node: Text;
        sourceRaw: string;
        lead: string;
        core: string;
        trail: string;
      }> = [];

      const placeholderTargets: Array<{
        el: HTMLInputElement | HTMLTextAreaElement;
        sourceRaw: string;
        lead: string;
        core: string;
        trail: string;
      }> = [];

      const neededStrings = new Set<string>();

      // 1. Collect eligible text nodes
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;
      while (node) {
        const parentEl = node.parentElement;
        const currentVal = node.nodeValue ?? '';
        if (parentEl && currentVal.trim().length > 0 && !isExcludedElement(parentEl)) {
          const tracked = textMap.get(node);
          let sourceRaw: string | null = null;

          if (tracked) {
            if (currentVal === tracked.appliedValue) {
              if (tracked.appliedLang === targetLang) {
                // Already translated for this language
                node = walker.nextNode() as Text | null;
                continue;
              }
              // Switched between non-English languages: use original English source
              sourceRaw = tracked.en;
            } else {
              // React updated the text content dynamically
              if (shouldTranslateText(currentVal, targetLang)) {
                sourceRaw = currentVal;
                tracked.en = currentVal;
              } else {
                // React rendered native target-language text directly
                textMap.delete(node);
              }
            }
          } else if (shouldTranslateText(currentVal, targetLang)) {
            sourceRaw = currentVal;
          }

          if (sourceRaw) {
            const { lead, core, trail } = splitWhitespace(sourceRaw);
            if (shouldTranslateText(core, targetLang)) {
              textTargets.push({ node, sourceRaw, lead, core, trail });
              if (getCachedTranslation(core, targetLang) === undefined) {
                neededStrings.add(core);
              }
            }
          }
        }
        node = walker.nextNode() as Text | null;
      }

      // 2. Collect eligible input / textarea placeholders
      const fields = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input[placeholder], textarea[placeholder]'
      );
      fields.forEach((field) => {
        if (isExcludedElement(field)) return;
        const currentPlaceholder = field.placeholder ?? '';
        if (!currentPlaceholder.trim()) return;

        const tracked = placeholderMap.get(field);
        let sourceRaw: string | null = null;

        if (tracked) {
          if (currentPlaceholder === tracked.appliedValue) {
            if (tracked.appliedLang === targetLang) return;
            sourceRaw = tracked.en;
          } else if (shouldTranslateText(currentPlaceholder, targetLang)) {
            sourceRaw = currentPlaceholder;
            tracked.en = currentPlaceholder;
          } else {
            placeholderMap.delete(field);
          }
        } else if (shouldTranslateText(currentPlaceholder, targetLang)) {
          sourceRaw = currentPlaceholder;
        }

        if (sourceRaw) {
          const { lead, core, trail } = splitWhitespace(sourceRaw);
          if (shouldTranslateText(core, targetLang)) {
            placeholderTargets.push({ el: field, sourceRaw, lead, core, trail });
            if (getCachedTranslation(core, targetLang) === undefined) {
              neededStrings.add(core);
            }
          }
        }
      });

      if (textTargets.length === 0 && placeholderTargets.length === 0) {
        return;
      }

      // Apply any cached translations immediately for zero flicker
      const applyTranslations = (translations?: Map<string, string>) => {
        if (cancelled) return;
        applyingMutations = true;
        try {
          for (const item of textTargets) {
            if (!item.node.isConnected) continue;
            const translatedCore =
              translations?.get(item.core) ?? getCachedTranslation(item.core, targetLang);
            if (!translatedCore) continue;
            const nextVal = `${item.lead}${translatedCore}${item.trail}`;
            if (item.node.nodeValue !== nextVal) {
              item.node.nodeValue = nextVal;
            }
            textMap.set(item.node, {
              en: item.sourceRaw,
              appliedLang: targetLang,
              appliedValue: nextVal,
            });
          }

          for (const item of placeholderTargets) {
            if (!item.el.isConnected) continue;
            const translatedCore =
              translations?.get(item.core) ?? getCachedTranslation(item.core, targetLang);
            if (!translatedCore) continue;
            const nextVal = `${item.lead}${translatedCore}${item.trail}`;
            if (item.el.placeholder !== nextVal) {
              item.el.placeholder = nextVal;
            }
            placeholderMap.set(item.el, {
              en: item.sourceRaw,
              appliedLang: targetLang,
              appliedValue: nextVal,
            });
          }
        } finally {
          applyingMutations = false;
        }
      };

      applyTranslations();

      // Fetch uncached strings in one batched call
      if (neededStrings.size > 0) {
        setBusy(1);
        try {
          const translatedMap = await translateStringsBatch(
            Array.from(neededStrings),
            targetLang
          );
          if (!cancelled) {
            applyTranslations(translatedMap);
          }
        } finally {
          setBusy(-1);
        }
      }
    };

    const scheduleScan = (delayMs = 120) => {
      if (cancelled) return;
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        void scanAndTranslate();
      }, delayMs);
    };

    // Initial scan right after current render settles
    scheduleScan(40);

    const observer = new MutationObserver(() => {
      if (applyingMutations || cancelled) return;
      scheduleScan(130);
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      onTranslatingRef.current?.(false);
    };
  }, [language, routeKey]);

  return null;
}
