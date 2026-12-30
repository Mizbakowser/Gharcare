import { AlarmClock, BellRing, Clock, SkipForward } from 'lucide-react';
import type { ActiveReminderAlert, ReminderActionStatus } from '../types/gharcare';
import { SlidePillConfirm } from './SlidePillConfirm';

interface ReminderAlertBannerProps {
  alerts: ActiveReminderAlert[];
  onAction: (alert: ActiveReminderAlert, status: ReminderActionStatus) => void;
}

export function ReminderAlertBanner({
  alerts,
  onAction,
}: ReminderAlertBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="no-print mb-6 space-y-3"
    >
      {alerts.map((item) => {
        const isPre = item.phase === 'pre';
        const isSnoozed = item.phase === 'snoozed';
        const badgeLabel = isPre
          ? `Pre-reminder · ${item.preReminderMinutes} min before`
          : isSnoozed
            ? 'Snoozed reminder'
            : 'Exact time reminder';

        return (
          <div
            key={item.alertKey}
            className={`rounded-2xl border p-4 sm:p-5 shadow-[0_6px_20px_-14px_rgba(15,37,55,0.16)] ${
              isPre
                ? 'border-[#B7E1DC] bg-[#E6F5F3]'
                : 'border-[#F9C9C4] bg-[#FFF2F0]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex min-w-0 items-start gap-3">
                {isPre ? (
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#0D6E6E]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <BellRing
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#D14338]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 space-y-1">
                  <p
                    className={`text-xs font-semibold ${
                      isPre ? 'text-[#0D6E6E]' : 'text-[#D14338]'
                    }`}
                  >
                    {badgeLabel}
                  </p>
                  <h2 className="font-display text-base font-semibold text-[#0F2537] break-words">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#344B5E] break-words">
                    {item.subtitle}
                  </p>
                  {item.sourceLine && (
                    <p className="text-xs text-[#5B7083] break-words">
                      Confirmed instruction: &ldquo;{item.sourceLine}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="flex-1 min-w-0 sm:max-w-[300px]">
                  <SlidePillConfirm
                    compact
                    label="Slide pill for Taken"
                    confirmedLabel="Marked taken"
                    onConfirm={() => onAction(item, 'taken')}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAction(item, 'snoozed')}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#B7E1DC] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#0D6E6E] transition-colors hover:bg-[#F4FAF8] whitespace-nowrap cursor-pointer"
                  >
                    <AlarmClock className="h-4 w-4" aria-hidden="true" />
                    Snooze
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction(item, 'skipped')}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#344B5E] transition-colors hover:border-[#0F2537] hover:text-[#0F2537] whitespace-nowrap cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" aria-hidden="true" />
                    Skipped
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
