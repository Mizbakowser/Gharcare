import { Info } from 'lucide-react';
import { APP_UI_COPY, type AppLanguage } from '../utils/i18n';

interface DisclaimerBannerProps {
  compact?: boolean;
  nightMode?: boolean;
  language?: AppLanguage;
}

export function DisclaimerBanner({
  compact = false,
  nightMode = false,
  language = 'en',
}: DisclaimerBannerProps) {
  const disclaimerText = APP_UI_COPY[language].disclaimer;

  return (
    <div
      role="note"
      aria-label="Medical boundary notice"
      className={
        nightMode
          ? 'border-b border-[#1E3750]/70 bg-[#0B192B]/65 text-[#8BA6BD]'
          : 'border-b border-[#DCEAE6] bg-[#FFFFFF]/80 text-[#5B7083]'
      }
    >
      <div
        className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-1.5 text-[11px]' : 'py-1.5 text-xs'
        }`}
      >
        <Info
          className={`h-3.5 w-3.5 shrink-0 ${
            nightMode ? 'text-[#2DD4BF]/85' : 'text-[#0D6E6E]'
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="leading-snug font-normal break-words">
          {disclaimerText}
        </p>
      </div>
    </div>
  );
}
