import { FileText } from 'lucide-react';
import type { DischargeSummary } from '../types/gharcare';
import { APP_UI_COPY, type AppLanguage } from '../utils/i18n';

interface SampleNoticeProps {
  summary: DischargeSummary;
  onUploadClick?: () => void;
  nightMode?: boolean;
  language?: AppLanguage;
}

export function SampleNotice({
  summary,
  onUploadClick,
  nightMode = false,
  language = 'en',
}: SampleNoticeProps) {
  if (!summary.isSample) return null;

  const copy = APP_UI_COPY[language].sampleNotice;

  return (
    <div
      role="status"
      className={`no-print flex flex-col gap-2.5 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
        nightMode
          ? 'border-[#1E3750] bg-[#0D1E32]/70 text-[#A8C0D4]'
          : 'border-[#E2E8F0] bg-[#FFFFFF]/60 text-[#64748B]'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <FileText
          className={`h-3.5 w-3.5 shrink-0 ${
            nightMode ? 'text-[#2DD4BF]' : 'text-[#1652A8]'
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="text-xs sm:text-sm leading-snug break-words">
          <strong
            className={`font-semibold ${
              nightMode ? 'text-[#F1F8FA]' : 'text-[#0F172A]'
            }`}
          >
            {copy.prefix}
          </strong>{' '}
          {copy.bodyBeforeName}{' '}
          <strong className="font-semibold">Mr. Ramesh Patel</strong>
          {copy.bodyAfterName}
        </p>
      </div>
      {onUploadClick && (
        <button
          type="button"
          onClick={onUploadClick}
          className={`inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            nightMode
              ? 'text-[#5EEAD4] hover:bg-[#132942]'
              : 'text-[#1652A8] hover:bg-[#EAF2FC]'
          }`}
        >
          {copy.uploadYours}
        </button>
      )}
    </div>
  );
}
