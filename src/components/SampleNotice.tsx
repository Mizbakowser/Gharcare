import { FileText } from 'lucide-react';
import type { DischargeSummary } from '../types/gharcare';

interface SampleNoticeProps {
  summary: DischargeSummary;
  onUploadClick?: () => void;
  nightMode?: boolean;
}

export function SampleNotice({
  summary,
  onUploadClick,
  nightMode = false,
}: SampleNoticeProps) {
  if (!summary.isSample) return null;

  return (
    <div
      role="status"
      className={`no-print flex flex-col gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
        nightMode
          ? 'border-[#334E68] bg-[#102438] text-[#CFE0EE]'
          : 'border-[#E2D9C8] bg-[#EFEAE0] text-[#3D524C]'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <FileText
          className={`h-4 w-4 shrink-0 ${
            nightMode ? 'text-[#2DD4BF]' : 'text-[#145C52]'
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
        <p className="text-sm leading-snug break-words">
          <strong
            className={`font-semibold ${
              nightMode ? 'text-[#F1F8FA]' : 'text-[#142320]'
            }`}
          >
            Sample data:
          </strong>{' '}
          Fictional example for{' '}
          <strong className="font-semibold">Mr. Ramesh Patel</strong>. Upload your own discharge paper to save a real Care Plan.
        </p>
      </div>
      {onUploadClick && (
        <button
          type="button"
          onClick={onUploadClick}
          className={`inline-flex min-h-[38px] w-full sm:w-auto shrink-0 items-center justify-center rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            nightMode
              ? 'border-[#2B4B69] bg-[#0B192B] text-[#5EEAD4] hover:bg-[#152E47]'
              : 'border-[#BCD8D0] bg-[#FFFDF9] text-[#145C52] hover:bg-[#F7F3EC]'
          }`}
        >
          Upload yours
        </button>
      )}
    </div>
  );
}
