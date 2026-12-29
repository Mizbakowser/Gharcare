import { Info } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../types/gharcare';

interface DisclaimerBannerProps {
  compact?: boolean;
  nightMode?: boolean;
}

export function DisclaimerBanner({
  compact = false,
  nightMode = false,
}: DisclaimerBannerProps) {
  return (
    <div
      role="note"
      aria-label="Medical boundary notice"
      className={
        nightMode
          ? 'border-b border-[#1A3148]/70 bg-[#0B192B]/60 text-[#8BA6BD]'
          : 'border-b border-[#E2E8F0]/70 bg-[#F5F7FB] text-[#64748B]'
      }
    >
      <div
        className={`mx-auto flex max-w-[1080px] items-center gap-2 px-4 sm:px-8 lg:px-12 ${
          compact ? 'py-1.5 text-[11px]' : 'py-1.5 text-xs'
        }`}
      >
        <Info
          className={`h-3.5 w-3.5 shrink-0 ${
            nightMode ? 'text-[#2DD4BF]/80' : 'text-[#1652A8]/80'
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="leading-snug font-normal break-words">
          {MANDATORY_DISCLAIMER}
        </p>
      </div>
    </div>
  );
}
