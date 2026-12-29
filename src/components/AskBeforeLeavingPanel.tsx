import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Plus,
} from 'lucide-react';
import type {
  AskBeforeLeavingCategory,
  AskBeforeLeavingItem,
} from '../types/gharcare';
import type { AppLanguage } from '../utils/i18n';
import { DRILL_COPY } from '../utils/drillI18n';

interface AskBeforeLeavingPanelProps {
  items: AskBeforeLeavingItem[];
  language: AppLanguage;
  summaryId: string;
  nightMode?: boolean;
  onAddItem: (entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }) => Promise<void> | void;
  onClarifyItem: (itemId: string, clarifiedNote: string) => Promise<void> | void;
}

export function AskBeforeLeavingPanel({
  items,
  language,
  summaryId,
  nightMode = false,
  onAddItem,
  onClarifyItem,
}: AskBeforeLeavingPanelProps) {
  const copy = DRILL_COPY[language];

  const [newQuestion, setNewQuestion] = useState('');
  const [submittingNew, setSubmittingNew] = useState(false);

  const [clarifyingId, setClarifyingId] = useState<string | null>(null);
  const [clarifyNote, setClarifyNote] = useState('');
  const [doctorConfirmedCheck, setDoctorConfirmedCheck] = useState(false);
  const [savingClarify, setSavingClarify] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const unresolved = items.filter((item) => item.status === 'unresolved');
  const clarified = items.filter((item) => item.status === 'clarified');

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    setSubmittingNew(true);
    setFormError(null);
    try {
      await onAddItem({
        summaryId,
        category: 'clarification-needed',
        question: trimmed,
        sourceLine: '',
      });
      setNewQuestion('');
    } catch {
      setFormError('Could not save that question right now. Please try again.');
    } finally {
      setSubmittingNew(false);
    }
  };

  const openClarifyForm = (itemId: string) => {
    setClarifyingId(itemId);
    setClarifyNote('');
    setDoctorConfirmedCheck(false);
    setFormError(null);
  };

  const handleSaveClarification = async (itemId: string) => {
    const trimmed = clarifyNote.trim();
    if (!doctorConfirmedCheck || !trimmed) return;
    setSavingClarify(true);
    setFormError(null);
    try {
      await onClarifyItem(itemId, trimmed);
      setClarifyingId(null);
      setClarifyNote('');
      setDoctorConfirmedCheck(false);
    } catch {
      setFormError('Could not save doctor clarification right now. Please try again.');
    } finally {
      setSavingClarify(false);
    }
  };

  return (
    <section
      aria-labelledby="ask-before-leaving-heading"
      className={`rounded-xl border p-5 sm:p-6 space-y-5 ${
        nightMode
          ? 'border-[#1E3750] bg-[#0F2237] text-[#F1F8FA]'
          : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A]'
      }`}
    >
      <div className="flex items-start gap-3">
        <ClipboardList
          className={`mt-0.5 h-6 w-6 shrink-0 ${
            nightMode ? 'text-[#2DD4BF]' : 'text-[#1652A8]'
          }`}
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <h2
            id="ask-before-leaving-heading"
            className={`font-display text-lg sm:text-xl font-semibold ${
              nightMode ? 'text-[#F1F8FA]' : 'text-[#0F172A]'
            }`}
          >
            {copy.askListHeading}
          </h2>
          <p
            className={`mt-1 text-sm leading-relaxed ${
              nightMode ? 'text-[#A8C0D4]' : 'text-[#334155]'
            }`}
          >
            {copy.askListSubtitle}
          </p>
        </div>
      </div>

      {/* Add custom doctor question */}
      <form
        onSubmit={handleAddSubmit}
        className="no-print flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="ask-before-leaving-input" className="sr-only">
          {copy.askListAddPlaceholder}
        </label>
        <input
          id="ask-before-leaving-input"
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder={copy.askListAddPlaceholder}
          maxLength={280}
          className={`min-h-[44px] min-w-0 flex-1 rounded-lg border px-3.5 text-[0.95rem] ${
            nightMode
              ? 'border-[#25415C] bg-[#081320] text-[#F1F8FA] placeholder:text-[#7E99B0]'
              : 'border-[#CBD5E1] bg-[#F5F7FB] text-[#0F172A] focus:bg-[#FFFFFF]'
          }`}
        />
        <button
          type="submit"
          disabled={submittingNew || !newQuestion.trim()}
          className={`inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed ${
            nightMode
              ? 'bg-[#2DD4BF] text-[#081320] hover:bg-[#5EEAD4] disabled:bg-[#1E3750] disabled:text-[#7E99B0]'
              : 'bg-[#1652A8] text-white hover:bg-[#103F85] disabled:bg-[#E2E8F0] disabled:text-[#64748B]'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          {copy.askListAddBtn}
        </button>
      </form>

      {formError && (
        <p role="alert" className="text-sm font-semibold text-[#DC2626]">
          {formError}
        </p>
      )}

      {items.length === 0 ? (
        <p
          className={`rounded-lg border p-4 text-sm leading-relaxed ${
            nightMode
              ? 'border-[#1E3750] bg-[#0B192B] text-[#A8C0D4]'
              : 'border-[#E2E8F0] bg-[#F5F7FB] text-[#64748B]'
          }`}
        >
          {copy.askListEmpty}
        </p>
      ) : (
        <div className="space-y-7">
          {/* Unresolved questions */}
          {unresolved.length > 0 && (
            <div className="space-y-3">
              <h3
                className={`text-xs font-semibold ${
                  nightMode ? 'text-[#F5C675]' : 'text-[#B45309]'
                }`}
              >
                {copy.askListUnresolvedHeading(unresolved.length)}
              </h3>
              <ul
                className={`divide-y rounded-xl border overflow-hidden ${
                  nightMode
                    ? 'divide-[#2C3F54] border-[#4A3B22] bg-[#1A2433]'
                    : 'divide-[#FDE68A] border-[#FDE68A] bg-[#FEF7E6]'
                }`}
              >
                {unresolved.map((item) => {
                  const isEditing = clarifyingId === item.id;
                  return (
                    <li key={item.id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle
                          className={`mt-0.5 h-5 w-5 shrink-0 ${
                            nightMode ? 'text-[#F5C675]' : 'text-[#B45309]'
                          }`}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p
                            className={`text-xs font-medium ${
                              nightMode ? 'text-[#F5C675]' : 'text-[#B45309]'
                            }`}
                          >
                            {copy.categoryLabels[item.category]}
                          </p>
                          <p
                            lang="en"
                            className={`text-sm sm:text-base font-semibold leading-snug break-words ${
                              nightMode ? 'text-[#F1F8FA]' : 'text-[#0F172A]'
                            }`}
                          >
                            {item.question}
                          </p>
                          {item.sourceLine && (
                            <div
                              className={`rounded-lg border px-3.5 py-2.5 ${
                                nightMode
                                  ? 'border-[#25415C] bg-[#0B192B]'
                                  : 'border-[#FDE68A] bg-[#FFFFFF]'
                              }`}
                            >
                              <p
                                className={`flex items-center gap-1.5 text-xs font-medium ${
                                  nightMode ? 'text-[#5EEAD4]' : 'text-[#1652A8]'
                                }`}
                              >
                                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {copy.sourceLineOriginalLabel}
                              </p>
                              <p
                                lang="en"
                                className={`mt-1 text-xs leading-relaxed break-words ${
                                  nightMode ? 'text-[#DCE9F2]' : 'text-[#0F172A]'
                                }`}
                              >
                                &ldquo;{item.sourceLine}&rdquo;
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {!isEditing ? (
                        <div className="no-print flex justify-end">
                          <button
                            type="button"
                            onClick={() => openClarifyForm(item.id)}
                            className={`inline-flex min-h-[40px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                              nightMode
                                ? 'border-[#614D2B] bg-[#0F2237] text-[#F5D69E] hover:bg-[#17304B]'
                                : 'border-[#D5B57B] bg-[#FFFFFF] text-[#6B3F0B] hover:bg-[#FFFBF2]'
                            }`}
                          >
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            {copy.markClarifiedTrigger}
                          </button>
                        </div>
                      ) : (
                        <div
                          className={`no-print space-y-3 rounded-lg border p-4 ${
                            nightMode
                              ? 'border-[#25415C] bg-[#0B192B]'
                              : 'border-[#E2E8F0] bg-[#FFFFFF]'
                          }`}
                        >
                          <label
                            htmlFor={`clarify-note-${item.id}`}
                            className={`block text-xs font-bold ${
                              nightMode ? 'text-[#F1F8FA]' : 'text-[#0F172A]'
                            }`}
                          >
                            {copy.clarifyConfirmPrompt}
                          </label>
                          <textarea
                            id={`clarify-note-${item.id}`}
                            rows={2}
                            maxLength={400}
                            value={clarifyNote}
                            onChange={(e) => setClarifyNote(e.target.value)}
                            placeholder={copy.clarifyNotePlaceholder}
                            className={`w-full rounded-lg border px-3 py-2 text-sm ${
                              nightMode
                                ? 'border-[#25415C] bg-[#081320] text-[#F1F8FA]'
                                : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#0F172A]'
                            }`}
                          />
                          <label
                            className={`flex items-start gap-2.5 text-xs font-semibold cursor-pointer ${
                              nightMode ? 'text-[#DCE9F2]' : 'text-[#0F172A]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={doctorConfirmedCheck}
                              onChange={(e) => setDoctorConfirmedCheck(e.target.checked)}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-[#1652A8]"
                            />
                            <span>{copy.clarifyConfirmCheckbox}</span>
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                            <button
                              type="button"
                              onClick={() => setClarifyingId(null)}
                              className={`inline-flex min-h-[40px] items-center justify-center rounded-lg border px-3.5 text-sm font-semibold cursor-pointer ${
                                nightMode
                                  ? 'border-[#25415C] bg-[#0F2237] text-[#C8DCEB]'
                                  : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#334155] hover:border-[#0F172A]'
                              }`}
                            >
                              {copy.clarifyCancelBtn}
                            </button>
                            <button
                              type="button"
                              disabled={
                                savingClarify ||
                                !doctorConfirmedCheck ||
                                !clarifyNote.trim()
                              }
                              onClick={() => void handleSaveClarification(item.id)}
                              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#1652A8] px-4 text-sm font-semibold text-white hover:bg-[#103F85] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              {copy.clarifySaveBtn}
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Clarified questions */}
          {clarified.length > 0 && (
            <div
              className={`space-y-3 border-t pt-5 ${
                nightMode ? 'border-[#1E3750]' : 'border-[#E2E8F0]'
              }`}
            >
              <h3
                className={`text-xs font-semibold ${
                  nightMode ? 'text-[#5EEAD4]' : 'text-[#1652A8]'
                }`}
              >
                {copy.askListClarifiedHeading(clarified.length)}
              </h3>
              <ul
                className={`divide-y rounded-xl border overflow-hidden ${
                  nightMode
                    ? 'divide-[#1E3E44] border-[#1F4A4A] bg-[#0D272E]'
                    : 'divide-[#BFDBFE] border-[#BFDBFE] bg-[#EAF2FC]'
                }`}
              >
                {clarified.map((item) => (
                  <li key={item.id} className="p-4 space-y-2">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          nightMode ? 'text-[#2DD4BF]' : 'text-[#1652A8]'
                        }`}
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p
                          className={`text-xs font-medium ${
                            nightMode ? 'text-[#5EEAD4]' : 'text-[#1652A8]'
                          }`}
                        >
                          {copy.categoryLabels[item.category]}
                          {item.clarifiedByName
                            ? ` · ${copy.clarifiedByLabel(item.clarifiedByName)}`
                            : ''}
                        </p>
                        <p
                          lang="en"
                          className={`text-sm font-semibold break-words ${
                            nightMode ? 'text-[#F1F8FA]' : 'text-[#0F172A]'
                          }`}
                        >
                          {item.question}
                        </p>
                        {item.clarifiedNote && (
                          <p
                            className={`text-sm break-words ${
                              nightMode ? 'text-[#B5EDE4]' : 'text-[#1652A8]'
                            }`}
                          >
                            <strong className="font-bold">{copy.clarifiedNoteLabel}:</strong>{' '}
                            {item.clarifiedNote}
                          </p>
                        )}
                        {item.sourceLine && (
                          <p
                            lang="en"
                            className={`text-xs break-words ${
                              nightMode ? 'text-[#A8C0D4]' : 'text-[#334155]'
                            }`}
                          >
                            {copy.sourceLineOriginalLabel}: &ldquo;{item.sourceLine}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
