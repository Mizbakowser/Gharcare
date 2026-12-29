import { useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileImage,
  FileText,
  FileUp,
  Loader2,
  Lock,
  RotateCcw,
} from 'lucide-react';
import {
  type DischargeSummary,
  type ExtractionDraft,
  type PageId,
  type UploadSourceType,
} from '../types/gharcare';
import { SAMPLE_DISCHARGE_SUMMARY } from '../data/sampleSummary';
import {
  FileValidationError,
  formatFileSize,
  processUploadedFile,
} from '../utils/fileUpload';
import {
  buildSummaryFromDraft,
  requestServerExtraction,
} from '../utils/extractSummary';
import { ExtractionReview } from '../components/ExtractionReview';
import { SampleNotice } from '../components/SampleNotice';
import { ErrorState, LoadingState } from '../components/StatePanels';

interface UploadPageProps {
  summary: DischargeSummary;
  saving: boolean;
  onApplySummary: (
    newSummary: DischargeSummary,
    sourceType: UploadSourceType,
    meta: {
      fileName?: string;
      fileSizeBytes?: number;
      mimeType?: string;
      imagePreviewDataUrl?: string;
    }
  ) => Promise<void>;
  onLoadSample: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function UploadPage({
  summary,
  saving,
  onApplySummary,
  onLoadSample,
  onNavigate,
}: UploadPageProps) {
  const [textInput, setTextInput] = useState(summary.isSample ? '' : summary.rawText);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourceType, setSourceType] = useState<UploadSourceType>(
    summary.isSample ? 'pasted-text' : summary.sourceType || 'pasted-text'
  );
  const [fileName, setFileName] = useState<string | null>(
    summary.isSample ? null : summary.fileName || null
  );
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(
    summary.isSample ? 0 : summary.fileSizeBytes || 0
  );
  const [mimeType, setMimeType] = useState<string>(
    summary.isSample ? 'text/plain' : summary.mimeType || 'text/plain'
  );
  const [imagePreviewDataUrl, setImagePreviewDataUrl] = useState<string>(
    summary.isSample ? '' : summary.imagePreviewDataUrl || ''
  );

  const [processingFile, setProcessingFile] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [draft, setDraft] = useState<ExtractionDraft | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    setDraft(null);
    const file = event.target.files?.[0];
    if (!file) return;

    setProcessingFile(true);
    try {
      const processed = await processUploadedFile(file);
      setSelectedFile(file);
      setSourceType(processed.sourceType);
      setFileName(processed.fileName);
      setFileSizeBytes(processed.fileSizeBytes);
      setMimeType(processed.mimeType);
      setImagePreviewDataUrl(processed.imagePreviewDataUrl);
      if (processed.extractedText) {
        setTextInput(processed.extractedText);
      }
      setFeedbackMsg(
        `Ready to extract from "${processed.fileName}" (${formatFileSize(processed.fileSizeBytes)}). Press "Extract for Review" below — nothing is saved until you confirm.`
      );
    } catch (err) {
      setSelectedFile(null);
      if (err instanceof FileValidationError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          'Could not read that file. Please make sure it is a valid PDF, image (JPG, PNG, WebP), or text file under 5 MB.'
        );
      }
      event.target.value = '';
    } finally {
      setProcessingFile(false);
    }
  };

  const handleExtractForReview = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);

    const hasBinaryFile = Boolean(
      selectedFile && (sourceType === 'pdf' || sourceType === 'image')
    );
    const trimmed = textInput.trim();

    if (trimmed.length > 100000) {
      setErrorMsg(
        'The pasted text is over 100,000 characters. Please paste the main discharge instructions.'
      );
      return;
    }

    if (trimmed.length < 10 && !hasBinaryFile) {
      setErrorMsg(
        'Please upload a PDF or image (max 5 MB), or paste discharge summary text first.'
      );
      return;
    }

    setExtracting(true);
    try {
      const extracted = await requestServerExtraction({
        text: trimmed,
        file: hasBinaryFile ? selectedFile : null,
      });
      setDraft(extracted);
      setFeedbackMsg(null);
      setTimeout(() => {
        reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not extract details from this summary. Please try again.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirmDraft = async () => {
    if (!draft) return;
    setErrorMsg(null);
    try {
      const confirmedSummary = buildSummaryFromDraft(draft, textInput, {
        fileName: fileName || '',
        fileSizeBytes: fileSizeBytes || new Blob([textInput]).size,
        mimeType: mimeType || 'text/plain',
        imagePreviewDataUrl,
      });
      await onApplySummary(confirmedSummary, sourceType, {
        fileName: fileName || '',
        fileSizeBytes: fileSizeBytes || new Blob([textInput]).size,
        mimeType: mimeType || 'text/plain',
        imagePreviewDataUrl,
      });
      setDraft(null);
      setFeedbackMsg(
        'Confirmed and saved to your Care Plan! Only the items you approved were added.'
      );
    } catch {
      setErrorMsg(
        'Could not save your confirmed Care Plan right now. Please check your connection and try again.'
      );
    }
  };

  const handleDiscardDraft = () => {
    setDraft(null);
    setFeedbackMsg('Draft discarded. Nothing was changed in your Care Plan.');
  };

  const handleUseSample = async () => {
    setErrorMsg(null);
    setDraft(null);
    setSelectedFile(null);
    setFileName(null);
    setFileSizeBytes(0);
    setMimeType('text/plain');
    setImagePreviewDataUrl('');
    setSourceType('sample');
    try {
      await onLoadSample();
      setTextInput(SAMPLE_DISCHARGE_SUMMARY.rawText);
      setFeedbackMsg(
        'Saved the made-up sample discharge summary for Mr. Ramesh Patel (fictional example only). You can also press "Extract for Review" to test the review screen.'
      );
    } catch {
      setErrorMsg('Could not load the sample summary right now. Please try again.');
    }
  };

  const handleClear = () => {
    setTextInput('');
    setSelectedFile(null);
    setDraft(null);
    setSourceType('pasted-text');
    setFileName(null);
    setFileSizeBytes(0);
    setMimeType('text/plain');
    setImagePreviewDataUrl('');
    setErrorMsg(null);
    setFeedbackMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Structured Page Header */}
      <div className="border-b border-[#E2E8F0] pb-5">
        <p className="text-xs font-medium text-[#64748B]">
          Step 1 of 2 · Upload &amp; Extract
        </p>
        <h1 className="mt-1 font-display text-balance text-[clamp(1.55rem,4vw,2.1rem)] font-semibold leading-tight text-[#0F172A]">
          Upload discharge summary
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#334155]">
          Upload a PDF or photo (max 5 MB), or paste the text. GharCare quotes exact source lines, marks unclear details as <strong className="font-semibold text-[#0F172A]">&ldquo;Ask your doctor&rdquo;</strong>, and waits for your confirmation before saving.
        </p>
      </div>

      <SampleNotice summary={summary} />

      {/* Primary Full-Width Input Card */}
      <section
        aria-labelledby="input-heading"
        className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="input-heading" className="font-display text-lg font-semibold text-[#0F172A]">
            Add discharge instructions
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
            <Lock className="h-3.5 w-3.5 text-[#1652A8]" aria-hidden="true" />
            Not stored on server
          </span>
        </div>

        {/* File Upload Dropzone */}
        <div className="mt-5">
          <input
            ref={fileInputRef}
            id="summary-file-input"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,application/pdf,image/jpeg,image/png,image/webp,text/plain"
            onChange={handleFileChange}
            className="sr-only"
          />
          <label
            htmlFor="summary-file-input"
            className="flex min-h-[112px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F7FB] px-4 py-5 text-center transition-colors hover:border-[#1652A8] hover:bg-[#EAF2FC]/50 cursor-pointer"
          >
            {processingFile ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#1652A8]" strokeWidth={2} aria-hidden="true" />
            ) : sourceType === 'image' && fileName ? (
              <FileImage className="h-5 w-5 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
            ) : (
              <FileUp className="h-5 w-5 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
            )}
            <span className="max-w-full break-words text-sm font-semibold text-[#0F172A]">
              {processingFile
                ? 'Checking file...'
                : fileName
                ? `${fileName} (${formatFileSize(fileSizeBytes)})`
                : 'Choose a PDF, image, or text file'}
            </span>
            <span className="font-mono text-xs text-[#64748B]">
              PDF, JPG, PNG, WebP, TXT, MD · Max 5 MB
            </span>
          </label>
        </div>

        {imagePreviewDataUrl && (
          <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-3.5">
            <p className="mb-2 text-xs font-medium text-[#334155]">
              Uploaded image preview
            </p>
            <img
              src={imagePreviewDataUrl}
              alt={`Uploaded discharge summary preview: ${fileName || 'image'}`}
              className="max-h-64 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] object-contain"
            />
          </div>
        )}

        <div className="mt-5">
          <label
            htmlFor="discharge-textarea"
            className="block text-sm font-medium text-[#0F172A]"
          >
            Or paste discharge summary text
          </label>
          <textarea
            id="discharge-textarea"
            rows={7}
            maxLength={100000}
            value={textInput}
            onChange={(e) => {
              setTextInput(e.target.value);
              if (!fileName) setSourceType('pasted-text');
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Example: Amoxicillin 500 mg PO BID x 5 days with meals. Follow up PCP in 7 days. Call clinic if fever >= 100.4°F..."
            className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1652A8]"
          />
        </div>

        {errorMsg && (
          <div className="mt-4">
            <ErrorState message={errorMsg} compact />
          </div>
        )}

        {extracting && (
          <div className="mt-4">
            <LoadingState
              title="Reading your discharge summary"
              description="Extracting written medicines, follow-up dates, restrictions, and warning signs with exact source lines."
              compact
            />
          </div>
        )}

        {feedbackMsg && (
          <div
            role="status"
            className="mt-4 flex flex-col gap-3 rounded-lg border border-[#BFDBFE] bg-[#EAF2FC] px-4 py-3 text-sm text-[#1652A8] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2 min-w-0">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <p className="font-medium break-words">{feedbackMsg}</p>
            </div>
            {!draft && (
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="inline-flex min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#1652A8] px-3.5 text-xs font-semibold text-white hover:bg-[#105234] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Care Plan
                <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            disabled={extracting || processingFile || saving}
            onClick={handleExtractForReview}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#1652A8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#103F85] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {extracting && <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />}
            {extracting ? 'Extracting details...' : 'Extract for Review'}
            {!extracting && <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={extracting || processingFile}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#EDF2F8] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            Clear
          </button>
        </div>
      </section>

      {/* Equal 2-Column Supporting Row */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-[#ECD6A5] bg-[#FEF7E7] p-5 sm:p-6">
          <div>
            <p className="text-xs font-medium text-[#92400E]">
              Made-up sample · Fictional only
            </p>
            <h2 className="mt-1.5 font-display text-base font-semibold text-[#0F172A]">
              Try our example summary
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5C3200]">
              Load the fictional summary for{' '}
              <strong className="font-semibold">Mr. Ramesh Patel (age 68)</strong>{' '}
              and press &ldquo;Extract for Review&rdquo; to inspect exact source lines.
            </p>
          </div>
          <button
            type="button"
            disabled={saving || extracting}
            onClick={handleUseSample}
            className="mt-5 inline-flex min-h-[42px] w-full sm:w-auto self-start items-center justify-center gap-2 rounded-lg bg-[#92400E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#78350F] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Load Made-Up Sample
          </button>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-[#0F172A]">
            How extraction stays honest
          </h3>
          <ul className="mt-3 divide-y divide-[#EDF2F8] text-sm leading-relaxed text-[#334155]">
            <li className="py-2 first:pt-0">Extracts medicines, follow-ups, restrictions, and warning signs.</li>
            <li className="py-2">Quotes the exact line from your summary on every item.</li>
            <li className="py-2">Marks anything missing or unclear as <strong className="font-semibold text-[#0F172A]">&ldquo;Ask your doctor&rdquo;</strong>.</li>
            <li className="py-2 last:pb-0">Nothing saves until you click <strong className="font-semibold text-[#0F172A]">Confirm &amp; Save</strong>.</li>
          </ul>
        </div>
      </div>

      {/* Step 2: Editable Review Screen */}
      {draft && (
        <div ref={reviewRef} className="scroll-mt-24">
          <ExtractionReview
            draft={draft}
            saving={saving}
            onChange={setDraft}
            onConfirm={handleConfirmDraft}
            onDiscard={handleDiscardDraft}
          />
        </div>
      )}

      {/* Currently Saved Summary */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Currently saved Care Plan summary
            </h2>
            <p className="mt-0.5 text-sm text-[#64748B] break-words">
              {summary.patientName} · {summary.dischargeDate} · {summary.medications.length} medicines
              {summary.fileName ? ` · ${summary.fileName}` : ''}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-2.5">
            <button
              type="button"
              onClick={() => setShowOriginal((prev) => !prev)}
              className="min-h-[42px] w-full sm:w-auto rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#EDF2F8] transition-colors cursor-pointer"
            >
              {showOriginal ? 'Hide original text' : 'View original text'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="min-h-[42px] w-full sm:w-auto rounded-lg bg-[#1652A8] px-4 text-sm font-semibold text-white hover:bg-[#103F85] transition-colors cursor-pointer"
            >
              Go to Care Plan
            </button>
          </div>
        </div>

        {showOriginal && (
          summary.rawText.trim() ? (
            <pre className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] p-4 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words text-[#0F172A]">
              {summary.rawText}
            </pre>
          ) : (
            <p className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F5F7FB] p-4 text-sm text-[#64748B]">
              No raw text was saved for this discharge summary.
            </p>
          )
        )}
      </section>
    </div>
  );
}
