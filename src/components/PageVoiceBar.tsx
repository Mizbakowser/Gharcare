import type { RefObject } from 'react';
import { Loader2 } from 'lucide-react';
import {
  GLOBAL_VOICE_COPY,
  LANGUAGE_OPTIONS,
  type AppLanguage,
} from '../utils/i18n';
import { extractReadablePageText } from '../utils/pageReadAloud';
import { ReadAloudButton } from './ReadAloudButton';

interface PageVoiceBarProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  contentRef: RefObject<HTMLDivElement | null>;
  resetKey: string;
  nightMode?: boolean;
  translatingPage?: boolean;
}

export function PageVoiceBar({
  language,
  onChangeLanguage,
  contentRef,
  resetKey,
  nightMode = false,
  translatingPage = false,
}: PageVoiceBarProps) {
  const copy = GLOBAL_VOICE_COPY[language];

  return (
    <div className="no-print no-read-aloud mb-6 flex flex-wrap items-center justify-between gap-3">
      {/* Clean Segmented Language Switcher */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="group"
          aria-label={copy.languageLabel}
          data-no-translate="true"
          className={`inline-flex items-center gap-0.5 rounded-xl border p-0.5 ${
            nightMode
              ? 'border-[#1E3750] bg-[#0F2237]'
              : 'border-[#DCEAE6] bg-[#EBF5F2]/80'
          }`}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = language === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLanguage(opt.id)}
                aria-pressed={active}
                lang={opt.id}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? nightMode
                      ? 'bg-[#103239] text-[#5EEAD4]'
                      : 'bg-[#FFFFFF] text-[#0F2537] shadow-[0_1px_2px_rgba(15,37,55,0.08)]'
                    : nightMode
                    ? 'text-[#8BA6BD] hover:text-[#F1F8FA]'
                    : 'text-[#5B7083] hover:text-[#0F2537]'
                }`}
              >
                {opt.nativeLabel}
              </button>
            );
          })}
        </div>

        {translatingPage && language !== 'en' && (
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              nightMode ? 'text-[#5EEAD4]' : 'text-[#0D6E6E]'
            }`}
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>{copy.translatingPageLabel}</span>
          </span>
        )}
      </div>

      {/* Compact Read Aloud Trigger */}
      <ReadAloudButton
        getText={() => extractReadablePageText(contentRef.current)}
        resetKey={`${resetKey}:${language}`}
        lang={language}
        label={copy.readPageLabel}
        stopLabel={copy.stopReadingLabel}
        loadingLabel={copy.startingAudioLabel}
        nightMode={nightMode}
        compact
      />
    </div>
  );
}
