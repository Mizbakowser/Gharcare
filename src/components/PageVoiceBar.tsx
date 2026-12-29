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
      {/* Minimal Borderless Language Switcher */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="group"
          aria-label={copy.languageLabel}
          data-no-translate="true"
          className={`inline-flex items-center gap-0.5 rounded-lg p-0.5 ${
            nightMode ? 'bg-[#0F2237]' : 'bg-[#EDF2F8]/80'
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
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? nightMode
                      ? 'bg-[#173652] text-[#5EEAD4]'
                      : 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(20,35,32,0.06)]'
                    : nightMode
                    ? 'text-[#8BA6BD] hover:text-[#EBF4F7]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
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
              nightMode ? 'text-[#5EEAD4]' : 'text-[#1652A8]'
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
