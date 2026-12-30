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
      className={`rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,37,55,0.03)] ${
        compact ? 'p-4' : 'mx-auto max-w-2xl p-6 sm:p-8 space-y-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F3] text-[#0D6E6E]">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="font-display text-base sm:text-lg font-semibold text-[#0F2537]">
            {title}
          </p>
          {description && (
            <p className="text-sm leading-relaxed text-[#5B7083] break-words">
              {description}
            </p>
          )}
        </div>
      </div>

      {!compact && (
        <div className="space-y-2.5 border-t border-[#EBF5F2] pt-4">
          <div className="skeleton-line h-3.5 w-3/4 rounded-md" />
          <div className="skeleton-line h-3.5 w-1/2 rounded-md" />
        </div>
      )}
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
      className={`rounded-2xl border p-6 text-center sm:p-10 ${
        nightMode
          ? 'border-[#1E3750] bg-[#0F2237]'
          : 'border-[#DCEAE6] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,37,55,0.03)]'
      }`}
    >
      <div
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl border ${
          nightMode
            ? 'border-[#1D585E] bg-[#103239] text-[#2DD4BF]'
            : 'border-[#B7E1DC] bg-[#E6F5F3] text-[#0D6E6E]'
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </div>
      <h2
        className={`mt-4 font-display text-lg sm:text-xl font-semibold text-balance ${
          nightMode ? 'text-[#F1F8FA]' : 'text-[#0F2537]'
        }`}
      >
        {title}
      </h2>
      <p
        className={`mx-auto mt-2 max-w-md text-sm leading-relaxed break-words ${
          nightMode ? 'text-[#A8C0D4]' : 'text-[#5B7083]'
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
      className={`rounded-2xl border border-[#F9C9C4] bg-[#FFF2F0] text-[#8F231B] ${
        compact ? 'p-3.5 sm:p-4' : 'mx-auto max-w-2xl p-5 sm:p-6'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#D14338]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1">
            {title && (
              <p className="font-display text-base font-semibold text-[#0F2537]">
                {title}
              </p>
            )}
            <p className="text-sm font-medium leading-snug break-words">
              {message}
            </p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[40px] w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#F2B3AC] bg-[#FFFFFF] px-3.5 text-xs sm:text-sm font-semibold text-[#9E241C] transition-colors hover:bg-[#FFF8F7] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
