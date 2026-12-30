import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Download,
  Info,
  Pill,
  X,
} from 'lucide-react';
import type { DischargeSummary } from '../types/gharcare';
import {
  addDaysIso,
  CALENDAR_REDOWNLOAD_NOTICE,
  generateRemindersIcs,
  getMedicinesMissingEndDate,
  inferMedicineEndDate,
  triggerIcsDownload,
  type CalendarExportDraft,
  type GeneratedIcsResult,
} from '../utils/calendarIcs';
import { formatTime12h, isValidIsoDate } from '../utils/reminders';

interface CalendarExportModalProps {
  open: boolean;
  summary: DischargeSummary;
  initialDraft: CalendarExportDraft | null;
  promptedForMissingEndDates: boolean;
  onClose: () => void;
  onDownloaded: (result: GeneratedIcsResult) => void;
}

const QUICK_DURATION_DAYS = [7, 14, 30, 90];

export function CalendarExportModal({
  open,
  summary,
  initialDraft,
  promptedForMissingEndDates,
  onClose,
  onDownloaded,
}: CalendarExportModalProps) {
  const [draft, setDraft] = useState<CalendarExportDraft | null>(initialDraft);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialDraft) {
      setDraft(initialDraft);
      setValidationError(null);
    }
  }, [open, initialDraft]);

  if (!open || !draft) return null;

  const missingEndDates = getMedicinesMissingEndDate(draft);
  const includedMedsCount = draft.medicines.filter((m) => m.include).length;
  const includedFuCount = draft.followUps.filter((f) => f.include).length;

  const handleGlobalStartDateChange = (nextStart: string) => {
    if (!isValidIsoDate(nextStart)) return;
    setValidationError(null);
    const medById = new Map(summary.medications.map((m) => [m.id, m]));
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        startDate: nextStart,
        medicines: prev.medicines.map((item) => {
          const med = medById.get(item.reminder.medicationId);
          const inferred = inferMedicineEndDate(med, item.reminder, nextStart);
          return {
            ...item,
            startDate: nextStart,
            endDate: item.hasConfirmedEndDate
              ? inferred.endDate
              : item.endDate && item.endDate >= nextStart
                ? item.endDate
                : '',
          };
        }),
      };
    });
  };

  const updateMedicineDraft = (
    medId: string,
    updater: (item: CalendarExportDraft['medicines'][number]) => CalendarExportDraft['medicines'][number]
  ) => {
    setValidationError(null);
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        medicines: prev.medicines.map((item) =>
          item.reminder.id === medId ? updater(item) : item
        ),
      };
    });
  };

  const updateFollowUpDraft = (
    fuId: string,
    include: boolean
  ) => {
    setValidationError(null);
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        followUps: prev.followUps.map((item) =>
          item.reminder.id === fuId ? { ...item, include } : item
        ),
      };
    });
  };

  const handleDownload = () => {
    if (!draft) return;

    if (includedMedsCount === 0 && includedFuCount === 0) {
      setValidationError('Select at least one medicine or follow-up to include in the calendar file.');
      return;
    }

    const stillMissing = getMedicinesMissingEndDate(draft);
    if (stillMissing.length > 0) {
      setValidationError(
        `Please set a valid end date (on or after the start date) for: ${stillMissing
          .map((m) => m.reminder.medicineName)
          .join(', ')}.`
      );
      return;
    }

    const result = generateRemindersIcs(summary, draft);
    if (result.totalEventCount === 0) {
      setValidationError('No valid reminder events were ready to export.');
      return;
    }

    triggerIcsDownload(result);
    onDownloaded(result);
    onClose();
  };

  const needsEndDateItems = draft.medicines.filter((m) => !m.hasConfirmedEndDate);
  const confirmedEndDateItems = draft.medicines.filter((m) => m.hasConfirmedEndDate);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-export-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2537]/55 p-0 sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl sm:rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#DCEAE6] bg-[#F4FAF8] px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0D6E6E]">
              India Standard Time (Asia/Kolkata · IST)
            </p>
            <h2
              id="calendar-export-modal-title"
              className="mt-0.5 font-display text-lg sm:text-xl font-semibold text-[#0F2537]"
            >
              Add reminders to my calendar
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#344B5E]">
              Every event includes two alarms: 10 minutes before and at the exact time.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar export dialog"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] text-[#344B5E] hover:text-[#0F2537] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {promptedForMissingEndDates && missingEndDates.length > 0 && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#F9C9C4] bg-[#FFF2F0] p-3.5 text-sm text-[#5F2522]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#D14338]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-[#0F2537]">
                  {missingEndDates.length === 1
                    ? '1 medicine has no end date'
                    : `${missingEndDates.length} medicines have no end date`}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  Please choose an end date below (or uncheck a medicine to skip it) before downloading your calendar file.
                </p>
              </div>
            </div>
          )}

          {/* Global Start Date */}
          {draft.medicines.length > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label
                  htmlFor="ics-start-date"
                  className="block text-sm font-semibold text-[#0F2537]"
                >
                  Medicine start date (IST)
                </label>
                <p className="text-xs text-[#5B7083]">
                  First day these daily medicine reminders should appear on your calendar.
                </p>
              </div>
              <input
                id="ics-start-date"
                type="date"
                value={draft.startDate}
                onChange={(e) => handleGlobalStartDateChange(e.target.value)}
                className="min-h-[42px] rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F2537]"
              />
            </div>
          )}

          {/* Section A: Medicines needing user end date */}
          {needsEndDateItems.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F2537]">
                Set an end date for these medicines ({needsEndDateItems.length})
              </h3>
              <ul className="space-y-3">
                {needsEndDateItems.map((item) => {
                  const isMissing =
                    item.include &&
                    (!isValidIsoDate(item.endDate) || item.endDate < item.startDate);
                  return (
                    <li
                      key={item.reminder.id}
                      className={`rounded-xl border p-4 space-y-3 ${
                        isMissing
                          ? 'border-[#F9C9C4] bg-[#FFF8F7]'
                          : 'border-[#DCEAE6] bg-[#FFFFFF]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Pill className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                            <p className="text-sm font-semibold text-[#0F2537]">
                              {item.reminder.medicineName}
                              {item.reminder.dose ? ` (${item.reminder.dose})` : ''}
                            </p>
                          </div>
                          <p className="mt-1 text-xs text-[#344B5E]">
                            Times: {item.reminder.times.map(formatTime12h).join(', ')} IST
                          </p>
                          <p className="mt-0.5 text-xs text-[#5B7083]">
                            {item.inferredEndReason}
                          </p>
                        </div>

                        <label className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#344B5E] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.include}
                            onChange={(e) =>
                              updateMedicineDraft(item.reminder.id, (prev) => ({
                                ...prev,
                                include: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded border-[#C2D9D3] text-[#0D6E6E]"
                          />
                          Include
                        </label>
                      </div>

                      {item.include && (
                        <div className="space-y-2 border-t border-[#DCEAE6] pt-3">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <label
                              htmlFor={`end-date-${item.reminder.id}`}
                              className="text-xs font-semibold text-[#0F2537]"
                            >
                              End date (last day to remind)
                            </label>
                            <input
                              id={`end-date-${item.reminder.id}`}
                              type="date"
                              min={item.startDate}
                              value={item.endDate}
                              onChange={(e) =>
                                updateMedicineDraft(item.reminder.id, (prev) => ({
                                  ...prev,
                                  endDate: e.target.value,
                                }))
                              }
                              className="min-h-[40px] rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F2537]"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs text-[#5B7083]">Quick set:</span>
                            {QUICK_DURATION_DAYS.map((days) => {
                              const targetIso = addDaysIso(item.startDate, days - 1);
                              const active = item.endDate === targetIso;
                              return (
                                <button
                                  key={days}
                                  type="button"
                                  onClick={() =>
                                    updateMedicineDraft(item.reminder.id, (prev) => ({
                                      ...prev,
                                      endDate: targetIso,
                                    }))
                                  }
                                  className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#0D6E6E] text-white'
                                      : 'border border-[#C2D9D3] bg-[#FFFFFF] text-[#344B5E] hover:border-[#0D6E6E] hover:text-[#0F2537]'
                                  }`}
                                >
                                  {days} days
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Section B: Medicines with confirmed end dates */}
          {confirmedEndDateItems.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#0F2537]">
                Medicines with confirmed end dates ({confirmedEndDateItems.length})
              </h3>
              <ul className="divide-y divide-[#DCEAE6] rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]">
                {confirmedEndDateItems.map((item) => (
                  <li key={item.reminder.id} className="p-3.5 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F2537]">
                          {item.reminder.medicineName}
                          {item.reminder.dose ? ` (${item.reminder.dose})` : ''}
                        </p>
                        <p className="text-xs text-[#344B5E]">
                          {item.reminder.times.map(formatTime12h).join(', ')} IST · {item.inferredEndReason}
                        </p>
                      </div>
                      <label className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-semibold text-[#344B5E] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.include}
                          onChange={(e) =>
                            updateMedicineDraft(item.reminder.id, (prev) => ({
                              ...prev,
                              include: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-[#C2D9D3] text-[#0D6E6E]"
                        />
                        Include
                      </label>
                    </div>
                    {item.include && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B7083]">
                        <span>
                          {item.startDate} to
                        </span>
                        <label htmlFor={`confirmed-end-${item.reminder.id}`} className="sr-only">
                          End date for {item.reminder.medicineName}
                        </label>
                        <input
                          id={`confirmed-end-${item.reminder.id}`}
                          type="date"
                          min={item.startDate}
                          value={item.endDate}
                          onChange={(e) =>
                            updateMedicineDraft(item.reminder.id, (prev) => ({
                              ...prev,
                              endDate: e.target.value,
                            }))
                          }
                          className="min-h-[34px] rounded-md border border-[#C2D9D3] bg-[#FFFFFF] px-2 text-xs font-semibold text-[#0F2537]"
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Section C: Confirmed follow-ups */}
          {draft.followUps.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#0F2537]">
                Confirmed follow-up visits ({draft.followUps.length})
              </h3>
              <ul className="divide-y divide-[#DCEAE6] rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]">
                {draft.followUps.map((item) => (
                  <li
                    key={item.reminder.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-3.5"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F2537]">
                          {item.reminder.provider}
                        </p>
                        <p className="text-xs text-[#344B5E]">
                          {item.reminder.date} at {formatTime12h(item.reminder.time)} IST
                          {item.reminder.location ? ` · ${item.reminder.location}` : ''}
                        </p>
                      </div>
                    </div>
                    <label className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-semibold text-[#344B5E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.include}
                        onChange={(e) => updateFollowUpDraft(item.reminder.id, e.target.checked)}
                        className="h-4 w-4 rounded border-[#C2D9D3] text-[#0D6E6E]"
                      />
                      Include
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Re-download Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] p-3.5 text-xs sm:text-sm text-[#0D6E6E]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
            <span>{CALENDAR_REDOWNLOAD_NOTICE}</span>
          </div>

          {validationError && (
            <p role="alert" className="text-xs sm:text-sm font-semibold text-[#B8352B]">
              {validationError}
            </p>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#DCEAE6] bg-[#FFFFFF] px-5 py-4 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#344B5E] hover:text-[#0F2537] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-5 text-sm font-semibold text-white hover:bg-[#095555] transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            Download .ics calendar file
          </button>
        </div>
      </div>
    </div>
  );
}
