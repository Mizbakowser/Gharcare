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
          ? 'border-b border-[#1A3148] bg-[#0D1C2E] text-[#A8C0D4]'
          : 'border-b border-[#E2D9C8] bg-[#EFEAE0] text-[#3D524C]'
      }
    >
      <div
        className={`mx-auto flex max-w-6xl items-center gap-2 px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-1.5 text-xs' : 'py-2 text-xs sm:text-[0.84rem]'
        }`}
      >
        <Info
          className={`h-3.5 w-3.5 shrink-0 ${
            nightMode ? 'text-[#2DD4BF]' : 'text-[#145C52]'
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="leading-snug font-medium break-words">
          {MANDATORY_DISCLAIMER}
        </p>
      </div>
    </div>
  );
}
