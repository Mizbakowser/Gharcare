import type { ReactNode } from 'react';
import { AlertCircle, Loader2, RotateCcw, type LucideIcon } from 'lucide-react';

interface LoadingStateProps {
  title: string;
  description?: string;
  compact?: boolean;
}

export function LoadingState({
  title,
  description,
  compact = false,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 rounded-xl border border-[#E2D9C8] bg-[#FFFDF9] ${
        compact ? 'p-4' : 'mx-auto max-w-2xl p-6 sm:p-8'
      }`}
    >
      <Loader2
        className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#145C52]"
        strokeWidth={2}
        aria-hidden="true"
      />
      <div className="min-w-0 space-y-1">
        <p className="font-display text-base sm:text-lg font-semibold text-[#142320]">
          {title}
        </p>
        {description && (
          <p className="text-sm leading-relaxed text-[#3D524C] break-words">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  nightMode?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  nightMode = false,
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-xl border p-6 text-center sm:p-10 ${
        nightMode
          ? 'border-[#1E3750] bg-[#0F2237]'
          : 'border-[#E2D9C8] bg-[#FFFDF9]'
      }`}
    >
      <div
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl ${
          nightMode
            ? 'bg-[#15314B] text-[#2DD4BF]'
            : 'bg-[#E6F1ED] text-[#145C52]'
        }`}
      >
        <Icon className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
      </div>
      <h2
        className={`mt-4 font-display text-xl font-semibold ${
          nightMode ? 'text-[#F1F8FA]' : 'text-[#142320]'
        }`}
      >
        {title}
      </h2>
      <p
        className={`mx-auto mt-2 max-w-md text-[0.95rem] leading-relaxed break-words ${
          nightMode ? 'text-[#A8C0D4]' : 'text-[#3D524C]'
        }`}
      >
        {description}
      </p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
}

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = 'Try again',
  compact = false,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`rounded-xl border border-[#F0C4C0] bg-[#FDF0EE] text-[#8F2A25] ${
        compact ? 'p-3.5 sm:p-4' : 'mx-auto max-w-2xl p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#C83E37]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1">
            {title && (
              <p className="font-display text-base font-semibold text-[#142320]">
                {title}
              </p>
            )}
            <p className="text-sm font-semibold leading-snug break-words">
              {message}
            </p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[42px] w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#EAB4B1] bg-[#FFFDF9] px-3.5 text-sm font-semibold text-[#8F2A25] transition-colors hover:bg-[#FFF8F7] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
