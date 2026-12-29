import { AlertCircle, Check, Plus, Trash2, X } from 'lucide-react';
import {
  ASK_DOCTOR_LABEL,
  type ExtractedFollowUp,
  type ExtractedMedicine,
  type ExtractedRestriction,
  type ExtractedWarningSign,
  type ExtractionDraft,
} from '../types/gharcare';

interface ExtractionReviewProps {
  draft: ExtractionDraft;
  saving: boolean;
  onChange: (next: ExtractionDraft) => void;
  onConfirm: () => void;
  onDiscard: () => void;
}

function isAskDoctor(value: string): boolean {
  return value.trim().toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase();
}

export function ExtractionReview({
  draft,
  saving,
  onChange,
  onConfirm,
  onDiscard,
}: ExtractionReviewProps) {
  const askDoctorCount =
    draft.medicines.filter(
      (m) => isAskDoctor(m.name) || isAskDoctor(m.dose) || isAskDoctor(m.timing)
    ).length +
    draft.followUps.filter(
      (f) => isAskDoctor(f.dateOrTimeframe) || isAskDoctor(f.providerOrClinic) || isAskDoctor(f.notes)
    ).length +
    draft.restrictions.filter((r) => isAskDoctor(r.instruction)).length +
    draft.warningSigns.filter(
      (w) => isAskDoctor(w.sign) || isAskDoctor(w.action) || isAskDoctor(w.level)
    ).length;

  const updateMedicine = (idx: number, patch: Partial<ExtractedMedicine>) => {
    const next = draft.medicines.map((m, i) => (i === idx ? { ...m, ...patch } : m));
    onChange({ ...draft, medicines: next });
  };

  const removeMedicine = (idx: number) => {
    onChange({ ...draft, medicines: draft.medicines.filter((_, i) => i !== idx) });
  };

  const addMedicine = () => {
    onChange({
      ...draft,
      medicines: [
        ...draft.medicines,
        {
          id: `ext-med-new-${Date.now()}`,
          name: '',
          dose: ASK_DOCTOR_LABEL,
          timing: ASK_DOCTOR_LABEL,
          sourceLine: 'Added manually — verify against hospital paper',
        },
      ],
    });
  };

  const updateFollowUp = (idx: number, patch: Partial<ExtractedFollowUp>) => {
    const next = draft.followUps.map((f, i) => (i === idx ? { ...f, ...patch } : f));
    onChange({ ...draft, followUps: next });
  };

  const removeFollowUp = (idx: number) => {
    onChange({ ...draft, followUps: draft.followUps.filter((_, i) => i !== idx) });
  };

  const addFollowUp = () => {
    onChange({
      ...draft,
      followUps: [
        ...draft.followUps,
        {
          id: `ext-fu-new-${Date.now()}`,
          dateOrTimeframe: ASK_DOCTOR_LABEL,
          providerOrClinic: ASK_DOCTOR_LABEL,
          notes: ASK_DOCTOR_LABEL,
          sourceLine: 'Added manually — verify against hospital paper',
        },
      ],
    });
  };

  const updateRestriction = (idx: number, patch: Partial<ExtractedRestriction>) => {
    const next = draft.restrictions.map((r, i) => (i === idx ? { ...r, ...patch } : r));
    onChange({ ...draft, restrictions: next });
  };

  const removeRestriction = (idx: number) => {
    onChange({ ...draft, restrictions: draft.restrictions.filter((_, i) => i !== idx) });
  };

  const addRestriction = () => {
    onChange({
      ...draft,
      restrictions: [
        ...draft.restrictions,
        {
          id: `ext-res-new-${Date.now()}`,
          instruction: '',
          sourceLine: 'Added manually — verify against hospital paper',
        },
      ],
    });
  };

  const updateWarning = (idx: number, patch: Partial<ExtractedWarningSign>) => {
    const next = draft.warningSigns.map((w, i) => (i === idx ? { ...w, ...patch } : w));
    onChange({ ...draft, warningSigns: next });
  };

  const removeWarning = (idx: number) => {
    onChange({ ...draft, warningSigns: draft.warningSigns.filter((_, i) => i !== idx) });
  };

  const addWarning = () => {
    onChange({
      ...draft,
      warningSigns: [
        ...draft.warningSigns,
        {
          id: `ext-warn-new-${Date.now()}`,
          sign: '',
          level: 'Ask your doctor',
          action: ASK_DOCTOR_LABEL,
          sourceLine: 'Added manually — verify against hospital paper',
        },
      ],
    });
  };

  const fieldStyle = (value: string) =>
    isAskDoctor(value)
      ? 'border-[#C99B4E] bg-[#FDF4E3] text-[#5C3200] font-semibold'
      : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A]';

  return (
    <section
      aria-labelledby="review-heading"
      className="space-y-8 rounded-xl border-2 border-[#1652A8] bg-[#FFFFFF] p-5 sm:p-8"
    >
      <div className="space-y-2.5 border-b border-[#E2E8F0] pb-5">
        <p className="text-xs font-medium text-[#64748B]">
          Step 2 of 2 · Review &amp; Confirm
        </p>
        <h2 id="review-heading" className="font-display text-xl font-semibold text-[#0F172A] sm:text-2xl">
          Check every extracted detail before saving
        </h2>
        <p className="text-sm leading-relaxed text-[#334155]">
          Nothing has been added to your Care Plan yet. Edit any field, compare with the exact quoted source line, and remove anything that looks wrong.
        </p>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#64748B] tabular-nums">
          <span>{draft.medicines.length} medicines</span>
          <span aria-hidden="true">·</span>
          <span>{draft.followUps.length} follow-ups</span>
          <span aria-hidden="true">·</span>
          <span>{draft.restrictions.length} restrictions</span>
          <span aria-hidden="true">·</span>
          <span>{draft.warningSigns.length} warning signs</span>
        </div>

        {askDoctorCount > 0 && (
          <div
            role="note"
            className="flex items-start gap-2.5 rounded-lg border border-[#E8C98F] bg-[#FDF4E3] px-4 py-3 text-[0.95rem] text-[#5C3200]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A5300]" aria-hidden="true" />
            <p>
              <strong>{askDoctorCount} item{askDoctorCount === 1 ? '' : 's'}</strong>{' '}
              contain fields marked <strong>&ldquo;Ask your doctor&rdquo;</strong> because they were missing or unclear in the summary. Highlighted fields should be checked with your doctor or pharmacist.
            </p>
          </div>
        )}
      </div>

      {/* 1. Medicines */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#0F172A]">
            Medicines ({draft.medicines.length})
          </h3>
          <button
            type="button"
            onClick={addMedicine}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
            Add medicine
          </button>
        </div>

        {draft.medicines.length === 0 ? (
          <p className="text-[0.96rem] text-[#64748B]">
            No medicines were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.medicines.map((med, idx) => (
              <div
                key={med.id}
                className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FB]/60 p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Medicine name
                    </label>
                    <input
                      type="text"
                      value={med.name}
                      onChange={(e) => updateMedicine(idx, { name: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(med.name)}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Dose
                    </label>
                    <input
                      type="text"
                      value={med.dose}
                      onChange={(e) => updateMedicine(idx, { dose: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(med.dose)}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Timing
                    </label>
                    <input
                      type="text"
                      value={med.timing}
                      onChange={(e) => updateMedicine(idx, { timing: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(med.timing)}`}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3 sm:flex-row sm:items-start sm:justify-between">
                  <p className="text-sm text-[#334155]">
                    <strong className="font-bold text-[#0F172A]">Exact source line:</strong>{' '}
                    &ldquo;{med.sourceLine}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => removeMedicine(idx)}
                    className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Follow-Up Dates */}
      <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            Follow-up dates ({draft.followUps.length})
          </h3>
          <button
            type="button"
            onClick={addFollowUp}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
            Add follow-up
          </button>
        </div>

        {draft.followUps.length === 0 ? (
          <p className="text-[0.96rem] text-[#64748B]">
            No follow-up dates were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.followUps.map((fu, idx) => (
              <div
                key={fu.id}
                className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FB]/60 p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Date or timeframe
                    </label>
                    <input
                      type="text"
                      value={fu.dateOrTimeframe}
                      onChange={(e) => updateFollowUp(idx, { dateOrTimeframe: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(fu.dateOrTimeframe)}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Doctor or clinic
                    </label>
                    <input
                      type="text"
                      value={fu.providerOrClinic}
                      onChange={(e) => updateFollowUp(idx, { providerOrClinic: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(fu.providerOrClinic)}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Notes
                    </label>
                    <input
                      type="text"
                      value={fu.notes}
                      onChange={(e) => updateFollowUp(idx, { notes: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(fu.notes)}`}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3 sm:flex-row sm:items-start sm:justify-between">
                  <p className="text-sm text-[#334155]">
                    <strong className="font-bold text-[#0F172A]">Exact source line:</strong>{' '}
                    &ldquo;{fu.sourceLine}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => removeFollowUp(idx)}
                    className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Restrictions */}
      <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            Restrictions &amp; limits ({draft.restrictions.length})
          </h3>
          <button
            type="button"
            onClick={addRestriction}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
            Add restriction
          </button>
        </div>

        {draft.restrictions.length === 0 ? (
          <p className="text-[0.96rem] text-[#64748B]">
            No restrictions were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.restrictions.map((resItem, idx) => (
              <div
                key={resItem.id}
                className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FB]/60 p-4 sm:p-5"
              >
                <label className="block text-xs font-bold text-[#334155]">
                  Restriction or limit
                </label>
                <input
                  type="text"
                  value={resItem.instruction}
                  onChange={(e) => updateRestriction(idx, { instruction: e.target.value })}
                  className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(resItem.instruction)}`}
                />
                <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3 sm:flex-row sm:items-start sm:justify-between">
                  <p className="text-sm text-[#334155]">
                    <strong className="font-bold text-[#0F172A]">Exact source line:</strong>{' '}
                    &ldquo;{resItem.sourceLine}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => removeRestriction(idx)}
                    className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Warning Signs */}
      <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">
            Warning signs ({draft.warningSigns.length})
          </h3>
          <button
            type="button"
            onClick={addWarning}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-3 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
            Add warning sign
          </button>
        </div>

        {draft.warningSigns.length === 0 ? (
          <p className="text-[0.96rem] text-[#64748B]">
            No warning signs were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.warningSigns.map((w, idx) => (
              <div
                key={w.id}
                className="rounded-lg border border-[#E2E8F0] bg-[#F5F7FB]/60 p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Warning sign
                    </label>
                    <input
                      type="text"
                      value={w.sign}
                      onChange={(e) => updateWarning(idx, { sign: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(w.sign)}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Urgency
                    </label>
                    <select
                      value={w.level}
                      onChange={(e) =>
                        updateWarning(idx, {
                          level: e.target.value as ExtractedWarningSign['level'],
                        })
                      }
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(w.level)}`}
                    >
                      <option value="call-doctor">Call your doctor</option>
                      <option value="emergency">Emergency care immediately</option>
                      <option value="Ask your doctor">Ask your doctor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#334155]">
                      Action to take
                    </label>
                    <input
                      type="text"
                      value={w.action}
                      onChange={(e) => updateWarning(idx, { action: e.target.value })}
                      className={`mt-1 min-h-[44px] w-full rounded-lg border px-3 text-[0.96rem] ${fieldStyle(w.action)}`}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3 sm:flex-row sm:items-start sm:justify-between">
                  <p className="text-sm text-[#334155]">
                    <strong className="font-bold text-[#0F172A]">Exact source line:</strong>{' '}
                    &ldquo;{w.sourceLine}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => removeWarning(idx)}
                    className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-[#DC2626] hover:bg-[#FEF2F2] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirm or Discard */}
      <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-5 text-base font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
          Discard draft
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={onConfirm}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-lg bg-[#1652A8] px-7 text-base font-semibold text-white hover:bg-[#1652A8] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          {saving ? 'Saving to Care Plan...' : 'Confirm & Save to Care Plan'}
        </button>
      </div>
    </section>
  );
}
