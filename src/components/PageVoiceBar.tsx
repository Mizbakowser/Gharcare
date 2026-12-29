import type { RefObject } from 'react';
import { Languages } from 'lucide-react';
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
}

export function PageVoiceBar({
  language,
  onChangeLanguage,
  contentRef,
  resetKey,
  nightMode = false,
}: PageVoiceBarProps) {
  const copy = GLOBAL_VOICE_COPY[language];

  return (
    <div
      className={`no-print no-read-aloud mb-7 flex flex-col gap-3 border-b pb-3.5 sm:flex-row sm:items-center sm:justify-between ${
        nightMode ? 'border-[#1A3148]' : 'border-[#E2D9C8]/80'
      }`}
    >
      {/* Language Segmented Selector */}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
            nightMode ? 'text-[#8BA6BD]' : 'text-[#61756F]'
          }`}
        >
          <Languages
            className={`h-3.5 w-3.5 shrink-0 ${
              nightMode ? 'text-[#2DD4BF]' : 'text-[#145C52]'
            }`}
            aria-hidden="true"
          />
          {copy.languageLabel}
        </span>

        <div
          role="group"
          aria-label={copy.languageLabel}
          className={`grid flex-1 grid-cols-3 gap-1 rounded-lg border p-0.5 sm:inline-flex sm:flex-none ${
            nightMode
              ? 'border-[#1E3750] bg-[#0B192B]'
              : 'border-[#E2D9C8] bg-[#FFFDF9]'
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
                className={`min-h-[36px] rounded-md px-2.5 sm:px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? nightMode
                      ? 'bg-[#2DD4BF] text-[#081320]'
                      : 'bg-[#145C52] text-[#FFFDF9]'
                    : nightMode
                    ? 'text-[#A8C0D4] hover:text-white'
                    : 'text-[#3D524C] hover:text-[#142320]'
                }`}
              >
                {opt.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Universal Read Aloud Button for the Current Page */}
      <ReadAloudButton
        getText={() => extractReadablePageText(contentRef.current)}
        resetKey={`${resetKey}:${language}`}
        lang={language}
        label={copy.readPageLabel}
        stopLabel={copy.stopReadingLabel}
        loadingLabel={copy.startingAudioLabel}
        nightMode={nightMode}
        compact
        className="w-full sm:w-auto [&>button]:w-full sm:[&>button]:w-auto"
      />
    </div>
  );
}
