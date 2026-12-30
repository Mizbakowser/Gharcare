import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASK_DOCTOR_LABEL,
  type ExtractedFollowUp,
  type ExtractedMedicine,
  type ExtractedRestriction,
  type ExtractedWarningSign,
  type ExtractionConfidence,
  type ExtractionDraft,
} from '../types/gharcare';

export interface OriginalDocumentPreview {
  fileName?: string | null;
  mimeType?: string;
  objectUrl?: string | null;
  imagePreviewDataUrl?: string;
  rawText?: string;
}

interface ExtractionReviewProps {
  draft: ExtractionDraft;
  saving: boolean;
  originalDocument?: OriginalDocumentPreview;
  onChange: (next: ExtractionDraft) => void;
  onConfirm: () => void;
  onDiscard: () => void;
}

function isAskDoctor(value: string): boolean {
  return value.trim().toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase();
}

function resolveItemSafety(
  fields: string[],
  sourceLine: string,
  confidence?: ExtractionConfidence,
  reviewWarning?: string
): { level: ExtractionConfidence; label: string; warning: string | null } {
  const hasUnclear = fields.some((f) => !f.trim() || isAskDoctor(f));
  const missingSource = !sourceLine.trim() || isAskDoctor(sourceLine);
  if (hasUnclear || missingSource || confidence === 'needs-review') {
    return {
      level: 'needs-review',
      label: 'Needs verification',
      warning:
        reviewWarning ||
        (hasUnclear
          ? 'Contains "Ask your doctor" or blank field — verify against the original discharge sheet or ask your doctor/pharmacist before use.'
          : 'Could not verify exact source line — check carefully against original hospital paper.'),
    };
  }
  if (confidence === 'medium') {
    return {
      level: 'medium',
      label: 'Double-check wording',
      warning:
        reviewWarning ||
        'Extracted from uploaded image/PDF or contains medical abbreviations — compare visually with the original document.',
    };
  }
  return {
    level: 'high',
    label: 'Matched in source',
    warning: reviewWarning || null,
  };
}

function ConfidenceIndicator({
  level,
  label,
}: {
  level: ExtractionConfidence;
  label: string;
}) {
  if (level === 'needs-review') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D14338]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (level === 'medium') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D6E6E]">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

export function ExtractionReview({
  draft,
  saving,
  originalDocument,
  onChange,
  onConfirm,
  onDiscard,
}: ExtractionReviewProps) {
  const [showOriginalDoc, setShowOriginalDoc] = useState(
    Boolean(originalDocument?.objectUrl || originalDocument?.imagePreviewDataUrl)
  );
  const [confirmedChecked, setConfirmedChecked] = useState(false);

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

  const needsReviewCount =
    draft.medicines.filter(
      (m) =>
        resolveItemSafety([m.name, m.dose, m.timing], m.sourceLine, m.confidence, m.reviewWarning)
          .level === 'needs-review'
    ).length +
    draft.followUps.filter(
      (f) =>
        resolveItemSafety(
          [f.dateOrTimeframe, f.providerOrClinic],
          f.sourceLine,
          f.confidence,
          f.reviewWarning
        ).level === 'needs-review'
    ).length +
    draft.restrictions.filter(
      (r) =>
        resolveItemSafety([r.instruction], r.sourceLine, r.confidence, r.reviewWarning).level ===
        'needs-review'
    ).length +
    draft.warningSigns.filter(
      (w) =>
        resolveItemSafety([w.sign, w.level, w.action], w.sourceLine, w.confidence, w.reviewWarning)
          .level === 'needs-review'
    ).length;

  const mediumCount =
    draft.medicines.filter(
      (m) =>
        resolveItemSafety([m.name, m.dose, m.timing], m.sourceLine, m.confidence, m.reviewWarning)
          .level === 'medium'
    ).length +
    draft.followUps.filter(
      (f) =>
        resolveItemSafety(
          [f.dateOrTimeframe, f.providerOrClinic],
          f.sourceLine,
          f.confidence,
          f.reviewWarning
        ).level === 'medium'
    ).length +
    draft.restrictions.filter(
      (r) =>
        resolveItemSafety([r.instruction], r.sourceLine, r.confidence, r.reviewWarning).level ===
        'medium'
    ).length +
    draft.warningSigns.filter(
      (w) =>
        resolveItemSafety([w.sign, w.level, w.action], w.sourceLine, w.confidence, w.reviewWarning)
          .level === 'medium'
    ).length;

  const hasOriginalPreview = Boolean(
    originalDocument?.objectUrl ||
      originalDocument?.imagePreviewDataUrl ||
      originalDocument?.rawText?.trim()
  );
  const isPdfDoc =
    originalDocument?.mimeType === 'application/pdf' ||
    Boolean(originalDocument?.fileName?.toLowerCase().endsWith('.pdf'));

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
          confidence: 'needs-review',
          reviewWarning: 'Manually entered medicine — verify exact name, dose, and timing against your hospital discharge sheet.',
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
          confidence: 'needs-review',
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
          confidence: 'needs-review',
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
          confidence: 'needs-review',
        },
      ],
    });
  };

  const fieldStyle = (value: string) =>
    isAskDoctor(value) || !value.trim()
      ? 'border-[#C99B4E] bg-[#FEF8EC] text-[#5C3200] font-semibold'
      : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#0F2537]';

  return (
    <section
      aria-labelledby="review-heading"
      className="space-y-8 rounded-2xl border-2 border-[#0D6E6E] bg-[#FFFFFF] p-5 sm:p-8 shadow-[0_4px_18px_rgba(15,37,55,0.06)]"
    >
      <div className="space-y-3 border-b border-[#DCEAE6] pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0D6E6E]">
              Step 2 of 2 · Medical Safety Review &amp; Confirmation
            </p>
            <h2
              id="review-heading"
              className="mt-1 font-display text-xl font-semibold text-[#0F2537] sm:text-2xl"
            >
              Verify every extracted detail against your discharge document
            </h2>
          </div>

          {hasOriginalPreview && (
            <button
              type="button"
              onClick={() => setShowOriginalDoc((prev) => !prev)}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-3.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] transition-colors whitespace-nowrap cursor-pointer"
            >
              {showOriginalDoc ? (
                <>
                  <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Hide original document
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                  View original document
                </>
              )}
            </button>
          )}
        </div>

        <p className="text-sm leading-relaxed text-[#344B5E]">
          Nothing has been saved to your Care Plan yet. Compare each medicine name, dose, timing, and warning sign with the exact quoted source line and original document. Edit any mistake or remove items that should not be saved.
        </p>

        {/* Extraction Confidence & Item Count Strip */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-[#5B7083] tabular-nums">
          <span>{draft.medicines.length} medicines</span>
          <span aria-hidden="true">·</span>
          <span>{draft.followUps.length} follow-ups</span>
          <span aria-hidden="true">·</span>
          <span>{draft.restrictions.length} restrictions</span>
          <span aria-hidden="true">·</span>
          <span>{draft.warningSigns.length} warning signs</span>
          {needsReviewCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#D14338]">
                {needsReviewCount} flagged for verification
              </span>
            </>
          )}
          {mediumCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#B45309]">
                {mediumCount} to double-check
              </span>
            </>
          )}
        </div>

        {(askDoctorCount > 0 || needsReviewCount > 0) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#F3D8A8] bg-[#FEF8EC] px-4 py-3 text-sm text-[#5C3200]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>
                {Math.max(askDoctorCount, needsReviewCount)} item
                {Math.max(askDoctorCount, needsReviewCount) === 1 ? '' : 's'}
              </strong>{' '}
              need careful review because details were missing, unclear, or marked{' '}
              <strong>&ldquo;Ask your doctor&rdquo;</strong>. GharCare never invents dosages or timings—keep uncertain fields marked &ldquo;Ask your doctor&rdquo; until confirmed by your doctor or pharmacist.
            </p>
          </div>
        )}

        {/* Inline Original Document Viewer (PDF, Image, or Source Text) */}
        {showOriginalDoc && hasOriginalPreview && originalDocument && (
          <div className="mt-4 overflow-hidden rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]">
            <div className="flex items-center justify-between gap-2 border-b border-[#DCEAE6] bg-[#EBF5F2] px-4 py-2.5">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F2537] truncate">
                {isPdfDoc ? (
                  <FileText className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                ) : (
                  <FileImage className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                )}
                Original document reference
                {originalDocument.fileName ? ` · ${originalDocument.fileName}` : ''}
              </span>
              <span className="text-[11px] font-medium text-[#5B7083] shrink-0">
                Compare directly while editing
              </span>
            </div>
            <div className="p-4 space-y-3">
              {isPdfDoc && originalDocument.objectUrl ? (
                <div className="space-y-2">
                  <object
                    data={originalDocument.objectUrl}
                    type="application/pdf"
                    aria-label={`Original PDF preview: ${originalDocument.fileName || 'discharge summary'}`}
                    className="h-[360px] w-full rounded-lg border border-[#DCEAE6] bg-[#FFFFFF]"
                  >
                    <p className="p-4 text-sm text-[#5B7083]">
                      Inline PDF preview is not supported in this browser view. Refer to your downloaded file or extracted text below.
                    </p>
                  </object>
                </div>
              ) : originalDocument.objectUrl || originalDocument.imagePreviewDataUrl ? (
                <img
                  src={originalDocument.objectUrl || originalDocument.imagePreviewDataUrl}
                  alt={`Original discharge document: ${originalDocument.fileName || 'uploaded image'}`}
                  className="max-h-[360px] w-full rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] object-contain"
                />
              ) : null}

              {originalDocument.rawText?.trim() && (
                <pre className="max-h-56 overflow-y-auto rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[#0F2537]">
                  {originalDocument.rawText}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 1. Medicines */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#0F2537]">
            Medicines ({draft.medicines.length})
          </h3>
          <button
            type="button"
            onClick={addMedicine}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
            Add medicine
          </button>
        </div>

        {draft.medicines.length === 0 ? (
          <p className="text-sm text-[#5B7083]">
            No medicines were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.medicines.map((med, idx) => {
              const safety = resolveItemSafety(
                [med.name, med.dose, med.timing],
                med.sourceLine,
                med.confidence,
                med.reviewWarning
              );
              return (
                <div
                  key={med.id}
                  className={`rounded-xl border p-4 sm:p-5 ${
                    safety.level === 'needs-review'
                      ? 'border-[#F3D8A8] bg-[#FEF8EC]/50'
                      : 'border-[#DCEAE6] bg-[#F4FAF8]/60'
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5B7083]">
                      Medicine #{idx + 1}
                    </span>
                    <ConfidenceIndicator level={safety.level} label={safety.label} />
                  </div>

                  {safety.warning && (
                    <p
                      className={`mb-3 rounded-lg px-3 py-2 text-xs leading-relaxed ${
                        safety.level === 'needs-review'
                          ? 'border border-[#F9C9C4] bg-[#FFF2F0] text-[#9E241C]'
                          : 'border border-[#F3D8A8] bg-[#FEF8EC] text-[#6B3F0B]'
                      }`}
                    >
                      {safety.warning}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Medicine name
                      </label>
                      <input
                        type="text"
                        value={med.name}
                        onChange={(e) => updateMedicine(idx, { name: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(med.name)}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Dose
                      </label>
                      <input
                        type="text"
                        value={med.dose}
                        onChange={(e) => updateMedicine(idx, { dose: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(med.dose)}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Timing
                      </label>
                      <input
                        type="text"
                        value={med.timing}
                        onChange={(e) => updateMedicine(idx, { timing: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(med.timing)}`}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 border-t border-[#DCEAE6] pt-3 sm:flex-row sm:items-start sm:justify-between">
                    <p className="text-xs sm:text-sm text-[#344B5E]">
                      <strong className="font-semibold text-[#0F2537]">Exact source line:</strong>{' '}
                      &ldquo;{med.sourceLine}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => removeMedicine(idx)}
                      className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#D14338] hover:bg-[#FFF2F0] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Follow-Up Dates */}
      <div className="space-y-4 border-t border-[#DCEAE6] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#0F2537]">
            Follow-up appointments ({draft.followUps.length})
          </h3>
          <button
            type="button"
            onClick={addFollowUp}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
            Add follow-up
          </button>
        </div>

        {draft.followUps.length === 0 ? (
          <p className="text-sm text-[#5B7083]">
            No follow-up dates were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.followUps.map((fu, idx) => {
              const safety = resolveItemSafety(
                [fu.dateOrTimeframe, fu.providerOrClinic],
                fu.sourceLine,
                fu.confidence,
                fu.reviewWarning
              );
              return (
                <div
                  key={fu.id}
                  className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]/60 p-4 sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5B7083]">
                      Follow-up #{idx + 1}
                    </span>
                    <ConfidenceIndicator level={safety.level} label={safety.label} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Date or timeframe
                      </label>
                      <input
                        type="text"
                        value={fu.dateOrTimeframe}
                        onChange={(e) => updateFollowUp(idx, { dateOrTimeframe: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(fu.dateOrTimeframe)}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Doctor or clinic
                      </label>
                      <input
                        type="text"
                        value={fu.providerOrClinic}
                        onChange={(e) => updateFollowUp(idx, { providerOrClinic: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(fu.providerOrClinic)}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Notes
                      </label>
                      <input
                        type="text"
                        value={fu.notes}
                        onChange={(e) => updateFollowUp(idx, { notes: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(fu.notes)}`}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 border-t border-[#DCEAE6] pt-3 sm:flex-row sm:items-start sm:justify-between">
                    <p className="text-xs sm:text-sm text-[#344B5E]">
                      <strong className="font-semibold text-[#0F2537]">Exact source line:</strong>{' '}
                      &ldquo;{fu.sourceLine}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFollowUp(idx)}
                      className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#D14338] hover:bg-[#FFF2F0] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Restrictions */}
      <div className="space-y-4 border-t border-[#DCEAE6] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#0F2537]">
            Restrictions &amp; care limits ({draft.restrictions.length})
          </h3>
          <button
            type="button"
            onClick={addRestriction}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
            Add restriction
          </button>
        </div>

        {draft.restrictions.length === 0 ? (
          <p className="text-sm text-[#5B7083]">
            No restrictions were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.restrictions.map((resItem, idx) => {
              const safety = resolveItemSafety(
                [resItem.instruction],
                resItem.sourceLine,
                resItem.confidence,
                resItem.reviewWarning
              );
              return (
                <div
                  key={resItem.id}
                  className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]/60 p-4 sm:p-5"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-[#344B5E]">
                      Restriction or limit #{idx + 1}
                    </label>
                    <ConfidenceIndicator level={safety.level} label={safety.label} />
                  </div>
                  <input
                    type="text"
                    value={resItem.instruction}
                    onChange={(e) => updateRestriction(idx, { instruction: e.target.value })}
                    className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(resItem.instruction)}`}
                  />
                  <div className="mt-3 flex flex-col gap-2 border-t border-[#DCEAE6] pt-3 sm:flex-row sm:items-start sm:justify-between">
                    <p className="text-xs sm:text-sm text-[#344B5E]">
                      <strong className="font-semibold text-[#0F2537]">Exact source line:</strong>{' '}
                      &ldquo;{resItem.sourceLine}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => removeRestriction(idx)}
                      className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#D14338] hover:bg-[#FFF2F0] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Warning Signs */}
      <div className="space-y-4 border-t border-[#DCEAE6] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#0F2537]">
            Warning signs ({draft.warningSigns.length})
          </h3>
          <button
            type="button"
            onClick={addWarning}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
            Add warning sign
          </button>
        </div>

        {draft.warningSigns.length === 0 ? (
          <p className="text-sm text-[#5B7083]">
            No warning signs were found explicitly in this summary.
          </p>
        ) : (
          <div className="space-y-4">
            {draft.warningSigns.map((w, idx) => {
              const safety = resolveItemSafety(
                [w.sign, w.level, w.action],
                w.sourceLine,
                w.confidence,
                w.reviewWarning
              );
              return (
                <div
                  key={w.id}
                  className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]/60 p-4 sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5B7083]">
                      Warning sign #{idx + 1}
                    </span>
                    <ConfidenceIndicator level={safety.level} label={safety.label} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Warning sign
                      </label>
                      <input
                        type="text"
                        value={w.sign}
                        onChange={(e) => updateWarning(idx, { sign: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(w.sign)}`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Urgency
                      </label>
                      <select
                        value={w.level}
                        onChange={(e) =>
                          updateWarning(idx, {
                            level: e.target.value as ExtractedWarningSign['level'],
                          })
                        }
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(w.level)}`}
                      >
                        <option value="call-doctor">Call your doctor</option>
                        <option value="emergency">Emergency care immediately</option>
                        <option value="Ask your doctor">Ask your doctor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#344B5E]">
                        Action to take
                      </label>
                      <input
                        type="text"
                        value={w.action}
                        onChange={(e) => updateWarning(idx, { action: e.target.value })}
                        className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${fieldStyle(w.action)}`}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 border-t border-[#DCEAE6] pt-3 sm:flex-row sm:items-start sm:justify-between">
                    <p className="text-xs sm:text-sm text-[#344B5E]">
                      <strong className="font-semibold text-[#0F2537]">Exact source line:</strong>{' '}
                      &ldquo;{w.sourceLine}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => removeWarning(idx)}
                      className="inline-flex min-h-[38px] self-start items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#D14338] hover:bg-[#FFF2F0] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mandatory Medical Safety Confirmation Gate */}
      <div className="rounded-xl border border-[#B7E1DC] bg-[#E6F5F3]/70 p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-[#0F2537]">
              Required patient / caregiver confirmation
            </p>
            <p className="text-xs leading-relaxed text-[#344B5E]">
              AI extraction can misread handwriting or hospital abbreviations. Before these items become your active Care Plan and medicine reminders, please confirm you compared them with the original discharge summary.
            </p>
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] px-3.5 py-3 text-sm text-[#0F2537] cursor-pointer">
          <input
            type="checkbox"
            checked={confirmedChecked}
            onChange={(e) => setConfirmedChecked(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#C2D9D3] accent-[#0D6E6E] cursor-pointer"
          />
          <span className="leading-snug font-medium">
            I have checked these extracted medicine names, doses, timings, and warning signs against the original discharge instructions. Any field marked &ldquo;Ask your doctor&rdquo; will be confirmed with a doctor or pharmacist before use.
          </span>
        </label>
      </div>

      {/* Confirm or Discard */}
      <div className="flex flex-col gap-3 border-t border-[#DCEAE6] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-5 text-sm sm:text-base font-semibold text-[#0F2537] hover:border-[#0F2537] transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
          Discard draft
        </button>

        <button
          type="button"
          disabled={saving || !confirmedChecked}
          onClick={onConfirm}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-7 text-sm sm:text-base font-semibold text-white hover:bg-[#095555] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          {saving ? 'Saving to Care Plan...' : 'Confirm & Save to Care Plan'}
        </button>
      </div>
    </section>
  );
}
