import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileImage,
  FileText,
  FileUp,
  FolderOpen,
  Loader2,
  Lock,
  RotateCcw,
  Trash2,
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
  savedSummaries?: DischargeSummary[];
  canDeleteSummary?: boolean;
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
  onSelectSavedSummary?: (summaryId: string) => Promise<void>;
  onDeleteSavedSummary?: (summaryId: string) => Promise<void>;
  onLoadSample: () => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function UploadPage({
  summary,
  savedSummaries = [],
  canDeleteSummary = false,
  saving,
  onApplySummary,
  onSelectSavedSummary,
  onDeleteSavedSummary,
  onLoadSample,
  onNavigate,
}: UploadPageProps) {
  const [textInput, setTextInput] = useState(summary.isSample ? '' : summary.rawText);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileObjectUrl, setSelectedFileObjectUrl] = useState<string | null>(null);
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
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const reviewRef = useRef<HTMLDivElement>(null);

  // Clean up local object URL for uploaded PDF/image previews
  useEffect(() => {
    if (!selectedFile) {
      setSelectedFileObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setSelectedFileObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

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
        `Ready to extract from "${processed.fileName}" (${formatFileSize(processed.fileSizeBytes)}). Press "Extract for Review" below — nothing is saved until you verify and confirm.`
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
        'Confirmed and saved to your Discharge Summary Library & active Care Plan! Only the items you approved were added.'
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

  const handleActivateSaved = async (summaryId: string) => {
    if (!onSelectSavedSummary) return;
    setSwitchingId(summaryId);
    setErrorMsg(null);
    try {
      await onSelectSavedSummary(summaryId);
      setFeedbackMsg('Switched active Care Plan to the selected discharge summary.');
    } catch {
      setErrorMsg('Could not switch active summary right now. Please try again.');
    } finally {
      setSwitchingId(null);
    }
  };

  const handleDeleteSaved = async (summaryId: string) => {
    if (!onDeleteSavedSummary) return;
    setDeletingId(summaryId);
    setErrorMsg(null);
    try {
      await onDeleteSavedSummary(summaryId);
      if (inspectingId === summaryId) setInspectingId(null);
      setFeedbackMsg('Removed discharge summary from your library.');
    } catch {
      setErrorMsg('Could not delete that discharge summary right now.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Structured Page Header */}
      <div className="border-b border-[#DCEAE6] pb-5">
        <p className="text-xs font-semibold text-[#0D6E6E]">
          Step 1 of 2 · Upload, Preview &amp; Extract
        </p>
        <h1 className="mt-1 font-display text-balance text-[clamp(1.55rem,4vw,2.1rem)] font-semibold leading-tight text-[#0F2537]">
          Discharge summary upload &amp; library
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#344B5E]">
          Upload a PDF or photo (max 5 MB), or paste the text. GharCare quotes exact source lines, shows extraction confidence warnings, marks unclear details as{' '}
          <strong className="font-semibold text-[#0F2537]">&ldquo;Ask your doctor&rdquo;</strong>, and requires your confirmation before saving.
        </p>
      </div>

      <SampleNotice summary={summary} />

      {/* Primary Full-Width Input Card */}
      <section
        aria-labelledby="input-heading"
        className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="input-heading" className="font-display text-lg font-semibold text-[#0F2537]">
            Add discharge instructions
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B7083]">
            <Lock className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
            Private to your account &amp; authorised caregivers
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
            className="flex min-h-[112px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#C2D9D3] bg-[#F4FAF8] px-4 py-5 text-center transition-colors hover:border-[#0D6E6E] hover:bg-[#E6F5F3]/50 cursor-pointer"
          >
            {processingFile ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#0D6E6E]" strokeWidth={2} aria-hidden="true" />
            ) : sourceType === 'image' && fileName ? (
              <FileImage className="h-5 w-5 text-[#0D6E6E]" strokeWidth={1.9} aria-hidden="true" />
            ) : (
              <FileUp className="h-5 w-5 text-[#0D6E6E]" strokeWidth={1.9} aria-hidden="true" />
            )}
            <span className="max-w-full break-words text-sm font-semibold text-[#0F2537]">
              {processingFile
                ? 'Checking file...'
                : fileName
                ? `${fileName} (${formatFileSize(fileSizeBytes)})`
                : 'Choose a PDF, image, or text file'}
            </span>
            <span className="font-mono text-xs text-[#5B7083]">
              PDF, JPG, PNG, WebP, TXT, MD · Max 5 MB
            </span>
          </label>
        </div>

        {/* Original Uploaded Document Preview (PDF or Image) */}
        {sourceType === 'pdf' && selectedFileObjectUrl ? (
          <div className="mt-4 rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2537]">
                <FileText className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />
                Original PDF preview · {fileName}
              </p>
              <span className="font-mono text-[11px] text-[#5B7083]">
                {formatFileSize(fileSizeBytes)}
              </span>
            </div>
            <object
              data={selectedFileObjectUrl}
              type="application/pdf"
              aria-label={`Uploaded PDF preview: ${fileName || 'discharge summary'}`}
              className="h-[320px] w-full rounded-lg border border-[#DCEAE6] bg-[#FFFFFF]"
            >
              <p className="p-4 text-sm text-[#5B7083]">
                PDF ready for extraction. Inline PDF preview is not supported in this browser, but all pages will be read during extraction.
              </p>
            </object>
          </div>
        ) : imagePreviewDataUrl ? (
          <div className="mt-4 rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-3.5">
            <p className="mb-2 text-xs font-semibold text-[#0F2537]">
              Uploaded image preview{fileName ? ` · ${fileName}` : ''}
            </p>
            <img
              src={imagePreviewDataUrl}
              alt={`Uploaded discharge summary preview: ${fileName || 'image'}`}
              className="max-h-72 rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] object-contain"
            />
          </div>
        ) : null}

        <div className="mt-5">
          <label
            htmlFor="discharge-textarea"
            className="block text-sm font-medium text-[#0F2537]"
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
            className="mt-1.5 w-full rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] p-3.5 text-sm leading-relaxed text-[#0F2537] placeholder:text-[#94A3B8] focus:border-[#0D6E6E]"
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
              description="Extracting written medicines, follow-up dates, restrictions, and warning signs with exact source lines and verification warnings."
              compact
            />
          </div>
        )}

        {feedbackMsg && (
          <div
            role="status"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-4 py-3 text-sm text-[#0D6E6E] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2 min-w-0">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <p className="font-medium break-words">{feedbackMsg}</p>
            </div>
            {!draft && (
              <button
                type="button"
                onClick={() => onNavigate('care-plan')}
                className="inline-flex min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#0D6E6E] px-3.5 text-xs font-semibold text-white hover:bg-[#095555] whitespace-nowrap shrink-0 cursor-pointer"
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
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#095555] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {extracting && <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />}
            {extracting ? 'Extracting details...' : 'Extract for Review'}
            {!extracting && <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={extracting || processingFile}
            className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#0F2537] transition-colors hover:bg-[#EBF5F2] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            Clear
          </button>
        </div>
      </section>

      {/* Equal 2-Column Supporting Row */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-[#ECD6A5] bg-[#FEF8EC] p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold text-[#92400E]">
              Made-up sample · Fictional only
            </p>
            <h2 className="mt-1.5 font-display text-base font-semibold text-[#0F2537]">
              Try our example summary
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5C3200]">
              Load the fictional summary for{' '}
              <strong className="font-semibold">Mr. Ramesh Patel (age 68)</strong>{' '}
              and press &ldquo;Extract for Review&rdquo; to inspect exact source lines and confidence checks.
            </p>
          </div>
          <button
            type="button"
            disabled={saving || extracting}
            onClick={handleUseSample}
            className="mt-5 inline-flex min-h-[42px] w-full sm:w-auto self-start items-center justify-center gap-2 rounded-xl bg-[#92400E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#78350F] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Load Made-Up Sample
          </button>
        </div>

        <div className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-[#0F2537]">
            Medical safety guarantees
          </h3>
          <ul className="mt-3 divide-y divide-[#EBF5F2] text-sm leading-relaxed text-[#344B5E]">
            <li className="py-2 first:pt-0">Never invents medication names, dosages, or timings.</li>
            <li className="py-2">Quotes the exact line from your summary on every extracted item.</li>
            <li className="py-2">Marks missing or unclear details as <strong className="font-semibold text-[#0F2537]">&ldquo;Ask your doctor&rdquo;</strong> with review warnings.</li>
            <li className="py-2 last:pb-0">Requires your explicit confirmation against the original document before saving.</li>
          </ul>
        </div>
      </div>

      {/* Step 2: Editable Review Screen with Original Document Comparison */}
      {draft && (
        <div ref={reviewRef} className="scroll-mt-24">
          <ExtractionReview
            draft={draft}
            saving={saving}
            originalDocument={{
              fileName,
              mimeType,
              objectUrl: selectedFileObjectUrl,
              imagePreviewDataUrl,
              rawText: textInput,
            }}
            onChange={setDraft}
            onConfirm={handleConfirmDraft}
            onDiscard={handleDiscardDraft}
          />
        </div>
      )}

      {/* Discharge Summary Library (All Saved Firestore Documents) */}
      <section className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(15,37,55,0.03)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#EBF5F2] pb-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E6E]">
              <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Discharge Summary Library ({savedSummaries.length > 0 ? savedSummaries.length : 1})
            </div>
            <h2 className="mt-1 font-display text-base sm:text-lg font-semibold text-[#0F2537]">
              Saved discharge documents
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#5B7083]">
              Inspect original uploaded images and verbatim source text, or switch which saved discharge summary drives your active Care Plan.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('care-plan')}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0D6E6E] px-4 text-sm font-semibold text-white hover:bg-[#095555] transition-colors whitespace-nowrap cursor-pointer"
          >
            Go to Care Plan
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {savedSummaries.length > 0 ? (
          <ul className="divide-y divide-[#EBF5F2]">
            {savedSummaries.map((item) => {
              const isActive = item.id === summary.id;
              const isInspecting = inspectingId === item.id;
              const savedDate = item.updatedAtMs
                ? new Date(item.updatedAtMs).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : item.dischargeDate;

              return (
                <li key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="text-sm sm:text-base font-semibold text-[#0F2537] break-words">
                          {item.patientName}
                        </p>
                        {isActive && (
                          <span className="text-xs font-semibold text-[#0D6E6E]">
                            · Active Care Plan
                          </span>
                        )}
                        {item.isSample && (
                          <span className="text-xs font-semibold text-[#B45309]">
                            · Sample
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5B7083] break-words tabular-nums">
                        {item.hospitalName || 'Uploaded summary'} · {savedDate} ·{' '}
                        {item.medications.length} medicines · {item.followUps.length} follow-ups
                        {item.fileName ? ` · ${item.fileName}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setInspectingId(isInspecting ? null : item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {isInspecting ? 'Hide original' : 'View original'}
                      </button>

                      {!isActive && onSelectSavedSummary && (
                        <button
                          type="button"
                          disabled={switchingId === item.id}
                          onClick={() => void handleActivateSaved(item.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-3 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {switchingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          Set active
                        </button>
                      )}

                      {canDeleteSummary && !isActive && onDeleteSavedSummary && (
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => void handleDeleteSaved(item.id)}
                          aria-label={`Delete ${item.patientName}`}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#D14338] hover:bg-[#FFF2F0] disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {isInspecting && (
                    <div className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-4 space-y-3">
                      {item.imagePreviewDataUrl && (
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-[#344B5E]">
                            Saved document preview
                          </p>
                          <img
                            src={item.imagePreviewDataUrl}
                            alt={`Saved discharge document: ${item.fileName || item.patientName}`}
                            className="max-h-72 rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] object-contain"
                          />
                        </div>
                      )}
                      {item.rawText.trim() ? (
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-[#344B5E]">
                            Original verbatim text
                          </p>
                          <pre className="max-h-64 overflow-y-auto rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[#0F2537]">
                            {item.rawText}
                          </pre>
                        </div>
                      ) : (
                        <p className="text-xs text-[#5B7083]">
                          No raw text was saved for this discharge summary.
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F2537] break-words">
                  {summary.patientName}
                </p>
                <p className="text-xs text-[#5B7083] break-words">
                  {summary.dischargeDate} · {summary.medications.length} medicines
                  {summary.fileName ? ` · ${summary.fileName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOriginal((prev) => !prev)}
                className="min-h-[38px] rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F2537] hover:bg-[#EBF5F2] transition-colors cursor-pointer"
              >
                {showOriginal ? 'Hide original text' : 'View original text'}
              </button>
            </div>
            {showOriginal && (
              summary.rawText.trim() ? (
                <pre className="overflow-x-auto rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-4 font-mono text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words text-[#0F2537]">
                  {summary.rawText}
                </pre>
              ) : (
                <p className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-4 text-sm text-[#5B7083]">
                  No raw text was saved for this discharge summary.
                </p>
              )
            )}
          </div>
        )}
      </section>
    </div>
  );
}
