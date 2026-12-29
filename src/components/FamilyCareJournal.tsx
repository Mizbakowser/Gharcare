import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRightLeft,
  Check,
  ClipboardList,
  Copy,
  Loader2,
  MessageSquareText,
  Send,
  Trash2,
} from 'lucide-react';
import type {
  CareJournalShiftWindow,
  CaregiverNote,
  UserProfile,
} from '../types/gharcare';
import { GLOBAL_VOICE_COPY, type AppLanguage } from '../utils/i18n';
import { ReadAloudButton } from './ReadAloudButton';
import { ErrorState } from './StatePanels';

interface FamilyCareJournalProps {
  userProfile: UserProfile;
  patientName: string;
  notes: CaregiverNote[];
  journalError?: string | null;
  tasksDone: number;
  tasksTotal: number;
  shiftDone: number;
  shiftTotal: number;
  onAddNote: (
    note: Omit<CaregiverNote, 'id' | 'timestamp' | 'authorId' | 'createdAtMs'>
  ) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  compact?: boolean;
  language?: AppLanguage;
}

const CARE_NOTE_TOPICS: Array<
  Exclude<CaregiverNote['category'], 'Shift Handover'>
> = ['Medicine', 'Symptoms', 'Meals & Fluids', 'Questions'];

const ALL_FILTERS: Array<'All' | CaregiverNote['category']> = [
  'All',
  'Shift Handover',
  'Medicine',
  'Symptoms',
  'Meals & Fluids',
  'Questions',
];

const SHIFT_WINDOWS: CareJournalShiftWindow[] = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
];

const QUICK_CARE_PHRASES: Array<{
  label: string;
  text: string;
  topic: Exclude<CaregiverNote['category'], 'Shift Handover'>;
}> = [
  { label: 'Medicine given', text: 'Gave scheduled medicine on time.', topic: 'Medicine' },
  { label: 'Had meal', text: 'Finished meal and drank fluids comfortably.', topic: 'Meals & Fluids' },
  { label: 'Resting well', text: 'Resting comfortably, no new symptoms.', topic: 'Symptoms' },
  { label: 'Please call', text: 'Please call when free to check in.', topic: 'Questions' },
];

function getDefaultShiftWindow(): CareJournalShiftWindow {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getDateGroupKey(ms?: number): string {
  if (!ms) return 'earlier';
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function formatDateGroupLabel(ms?: number): string {
  if (!ms) return 'Earlier';
  const target = new Date(ms);
  const now = new Date();
  const todayKey = getDateGroupKey(now.getTime());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDateGroupKey(yesterday.getTime());
  const key = getDateGroupKey(ms);

  if (key === todayKey) return 'Today';
  if (key === yesterdayKey) return 'Yesterday';
  return target.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: target.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function formatExactTime(note: CaregiverNote): string {
  if (note.createdAtMs) {
    return new Date(note.createdAtMs).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  return note.timestamp || '';
}

function formatFullTooltip(note: CaregiverNote): string {
  if (note.createdAtMs) {
    return new Date(note.createdAtMs).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  return note.timestamp || '';
}

export function FamilyCareJournal({
  userProfile,
  patientName,
  notes,
  journalError,
  tasksDone,
  tasksTotal,
  shiftDone,
  shiftTotal,
  onAddNote,
  onDeleteNote,
  compact = false,
  language = 'en',
}: FamilyCareJournalProps) {
  const [composerMode, setComposerMode] = useState<'care-note' | 'shift-handover'>('care-note');
  const [topic, setTopic] =
    useState<Exclude<CaregiverNote['category'], 'Shift Handover'>>('Medicine');
  const [shiftWindow, setShiftWindow] = useState<CareJournalShiftWindow>(
    getDefaultShiftWindow
  );
  const [includeProgressSnapshot, setIncludeProgressSnapshot] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [filterCat, setFilterCat] = useState<'All' | CaregiverNote['category']>('All');
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedHandover, setCopiedHandover] = useState(false);
  const [showJumpLatest, setShowJumpLatest] = useState(false);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const hasMountedScrollRef = useRef(false);
  const isNearBottomRef = useRef(true);
  const prevCountRef = useRef(notes.length);

  const voiceCopy = GLOBAL_VOICE_COPY[language];
  const isPatient = userProfile.role === 'patient';
  const progressSnapshot = `Daily plan: ${tasksDone}/${tasksTotal} done · Shift prep: ${shiftDone}/${shiftTotal} done`;

  // Sort oldest -> newest for natural chat journal reading flow
  const chronologicalNotes = useMemo(() => {
    const filtered =
      filterCat === 'All' ? notes : notes.filter((n) => n.category === filterCat);
    return [...filtered].sort((a, b) => (a.createdAtMs ?? 0) - (b.createdAtMs ?? 0));
  }, [notes, filterCat]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{ key: string; label: string; items: CaregiverNote[] }> = [];
    for (const item of chronologicalNotes) {
      const key = getDateGroupKey(item.createdAtMs);
      const last = groups[groups.length - 1];
      if (last && last.key === key) {
        last.items.push(item);
      } else {
        groups.push({
          key,
          label: formatDateGroupLabel(item.createdAtMs),
          items: [item],
        });
      }
    }
    return groups;
  }, [chronologicalNotes]);

  const latestHandover = useMemo(() => {
    const handovers = notes.filter(
      (n) => n.entryType === 'shift-handover' || n.category === 'Shift Handover'
    );
    if (handovers.length === 0) return null;
    return handovers.reduce((latest, curr) =>
      (curr.createdAtMs ?? 0) >= (latest.createdAtMs ?? 0) ? curr : latest
    );
  }, [notes]);

  const scrollToLatest = (behavior: ScrollBehavior = 'smooth') => {
    const el = feedContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isNearBottomRef.current = true;
    setShowJumpLatest(false);
  };

  // Scroll smoothly on initial mount and when new messages arrive if near bottom
  useEffect(() => {
    const el = feedContainerRef.current;
    if (!el) return;
    if (!hasMountedScrollRef.current) {
      el.scrollTop = el.scrollHeight;
      hasMountedScrollRef.current = true;
      isNearBottomRef.current = true;
      setShowJumpLatest(false);
    } else if (notes.length > prevCountRef.current) {
      if (isNearBottomRef.current) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      } else {
        setShowJumpLatest(true);
      }
    }
    prevCountRef.current = notes.length;
  }, [notes.length, filterCat]);

  // Auto-grow textarea smoothly up to 112px
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const nextHeight = Math.min(Math.max(ta.scrollHeight, 44), 112);
    ta.style.height = `${nextHeight}px`;
  }, [messageText, composerMode]);

  const handleFeedScroll = () => {
    const el = feedContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 72;
    isNearBottomRef.current = nearBottom;
    setShowJumpLatest(!nearBottom && chronologicalNotes.length > 3);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = messageText.trim();
    if (!trimmed || sending) return;

    setLocalError(null);
    setSending(true);
    try {
      if (composerMode === 'shift-handover') {
        await onAddNote({
          author: userProfile.displayName,
          authorRole: userProfile.role,
          entryType: 'shift-handover',
          shiftWindow,
          category: 'Shift Handover',
          text: trimmed,
          handoverSummary: includeProgressSnapshot ? progressSnapshot : undefined,
        });
      } else {
        await onAddNote({
          author: userProfile.displayName,
          authorRole: userProfile.role,
          entryType: 'care-note',
          category: topic,
          text: trimmed,
        });
      }
      setMessageText('');
      window.requestAnimationFrame(() => scrollToLatest('smooth'));
    } catch {
      setLocalError('Could not post to the family care journal. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleQuickPhrase = (phrase: (typeof QUICK_CARE_PHRASES)[number]) => {
    setComposerMode('care-note');
    setTopic(phrase.topic);
    setMessageText((prev) => (prev.trim() ? `${prev.trim()} ${phrase.text}` : phrase.text));
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleDelete = async (noteId: string) => {
    setLocalError(null);
    setDeletingId(noteId);
    try {
      await onDeleteNote(noteId);
    } catch {
      setLocalError('Could not delete that entry right now. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyLatestHandover = async () => {
    if (!latestHandover) return;
    const lines = [
      `GharCare Shift Handover — ${patientName}`,
      `${latestHandover.shiftWindow ? `${latestHandover.shiftWindow} shift · ` : ''}${latestHandover.author} (${formatFullTooltip(latestHandover)})`,
      latestHandover.handoverSummary ? `Progress: ${latestHandover.handoverSummary}` : '',
      latestHandover.text,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedHandover(true);
      window.setTimeout(() => setCopiedHandover(false), 2500);
    } catch {
      setCopiedHandover(false);
    }
  };

  return (
    <section
      aria-labelledby="family-chat-journal-heading"
      className={
        compact
          ? 'flex h-full min-h-0 flex-col bg-[#FFFDF9] overflow-hidden'
          : 'rounded-2xl border border-[#E2D9C8] bg-[#FFFDF9] overflow-hidden shadow-[0_1px_2px_rgba(17,42,38,0.03),0_10px_28px_-16px_rgba(17,42,38,0.1)]'
      }
    >
      {/* Journal Header (Full Page View) */}
      {!compact && (
        <div className="flex flex-col gap-3 border-b border-[#E2D9C8] bg-[#F7F3EC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquareText
                className="h-5 w-5 shrink-0 text-[#145C52]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <h2
                id="family-chat-journal-heading"
                className="font-display text-lg font-semibold text-[#142320]"
              >
                Family care chat journal
              </h2>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[#3D524C]">
              Live timestamped notes and shift handovers shared between {patientName} and linked caregivers.
            </p>
          </div>

          {latestHandover && (
            <button
              type="button"
              onClick={() => void handleCopyLatestHandover()}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#E8D1A7] bg-[#FBF2E1] px-3.5 text-xs font-semibold text-[#9A6316] transition-colors hover:bg-[#EFEAE0] whitespace-nowrap cursor-pointer"
            >
              {copiedHandover ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Handover copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy latest handover
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Clean Filter Strip */}
      <div
        className={`flex items-center gap-1.5 overflow-x-auto border-b border-[#EFEAE0] bg-[#FFFDF9] py-2 ${
          compact ? 'px-3.5' : 'px-4 sm:px-6'
        }`}
      >
        {compact && latestHandover && (
          <button
            type="button"
            onClick={() => void handleCopyLatestHandover()}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-[#E8D1A7] bg-[#FBF2E1] px-2.5 text-xs font-semibold text-[#9A6316] whitespace-nowrap cursor-pointer"
          >
            {copiedHandover ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy handover
              </>
            )}
          </button>
        )}
        {ALL_FILTERS.map((cat) => {
          const active = filterCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              aria-pressed={active}
              className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#142320] text-[#FFFDF9]'
                  : 'border border-[#E2D9C8] bg-[#F7F3EC] text-[#3D524C] hover:border-[#145C52]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {(journalError || localError) && (
        <div className="px-4 pt-3 sm:px-6">
          <ErrorState message={(localError || journalError)!} compact />
        </div>
      )}

      {/* Chronological Chat & Shift Handover Stream */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={feedContainerRef}
          onScroll={handleFeedScroll}
          role="log"
          aria-live="polite"
          aria-label="Family care chat messages"
          className={
            compact
              ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[#F7F3EC] px-3.5 py-4 space-y-4'
              : 'max-h-[480px] min-h-[280px] overflow-y-auto overscroll-contain bg-[#F7F3EC] px-4 py-5 sm:px-6 space-y-5'
          }
        >
          {groupedByDate.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-2.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F1ED] text-[#145C52]">
                <MessageSquareText className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
              </div>
              <p className="font-display text-base font-semibold text-[#142320]">
                {filterCat === 'All'
                  ? 'Start your family care chat'
                  : `No ${filterCat.toLowerCase()} notes yet`}
              </p>
              <p className="max-w-xs text-sm leading-relaxed text-[#61756F]">
                Tap a quick update below or type a note to share medicine times, meals, and shift handovers.
              </p>
            </div>
          ) : (
            groupedByDate.map((group) => (
              <div key={group.key} className="space-y-3">
                {/* Date Divider */}
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E2D9C8]" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-semibold text-[#61756F] tracking-wide">
                    {group.label}
                  </span>
                  <div className="h-px flex-1 bg-[#E2D9C8]" aria-hidden="true" />
                </div>

                <div className="space-y-2.5">
                  {group.items.map((note) => {
                    const isHandover =
                      note.entryType === 'shift-handover' ||
                      note.category === 'Shift Handover';
                    const isMine =
                      Boolean(note.authorId) && note.authorId === userProfile.uid;
                    const canDelete = isPatient || !note.authorId || isMine;
                    const roleTag =
                      note.authorRole === 'patient'
                        ? 'Patient'
                        : note.authorRole === 'caregiver'
                        ? 'Caregiver'
                        : null;
                    const exactTime = formatExactTime(note);
                    const fullTooltip = formatFullTooltip(note);
                    const spokenNoteText = isHandover
                      ? `${note.shiftWindow ? `${note.shiftWindow} shift handover` : 'Shift handover'} from ${note.author}. ${note.handoverSummary ? `${note.handoverSummary}. ` : ''}${note.text}`
                      : `${note.author}, ${note.category}: ${note.text}`;

                    if (isHandover) {
                      return (
                        <article
                          key={note.id}
                          className="rounded-2xl border border-[#E8D1A7] bg-[#FBF2E1] p-3.5 sm:p-4 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-semibold text-[#9A6316]">
                              <span className="inline-flex items-center gap-1">
                                <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {note.shiftWindow
                                  ? `${note.shiftWindow} handover`
                                  : 'Shift handover'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">
                                {note.author}
                                {roleTag ? ` (${roleTag})` : ''}
                              </span>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <time
                                title={fullTooltip}
                                className="font-mono text-[11px] font-medium text-[#9A6316] tabular-nums mr-1"
                              >
                                {exactTime}
                              </time>
                              <ReadAloudButton
                                text={spokenNoteText}
                                lang={language}
                                label={voiceCopy.readNoteLabel}
                                stopLabel={voiceCopy.stopReadingLabel}
                                iconOnly
                              />
                              {canDelete && (
                                <button
                                  type="button"
                                  disabled={deletingId === note.id}
                                  onClick={() => void handleDelete(note.id)}
                                  aria-label="Delete shift handover"
                                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#9A6316] hover:bg-[#FDF0EE] hover:text-[#C83E37] disabled:opacity-50 cursor-pointer"
                                >
                                  {deletingId === note.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          {note.handoverSummary && (
                            <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8D1A7] bg-[#FFFDF9] px-2.5 py-1 font-mono text-[11px] text-[#3D524C]">
                              <ClipboardList className="h-3.5 w-3.5 shrink-0 text-[#145C52]" aria-hidden="true" />
                              <span>{note.handoverSummary}</span>
                            </p>
                          )}

                          <p className="whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed text-[#142320] break-words">
                            {note.text}
                          </p>
                        </article>
                      );
                    }

                    return (
                      <div
                        key={note.id}
                        className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isMine && (
                          <span
                            aria-hidden="true"
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#CFC4AE] bg-[#E6F1ED] text-[11px] font-bold text-[#145C52]"
                          >
                            {getInitials(note.author)}
                          </span>
                        )}

                        <article
                          className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 space-y-1 ${
                            isMine
                              ? 'rounded-br-sm bg-[#145C52] text-[#FFFDF9]'
                              : 'rounded-bl-sm border border-[#E2D9C8] bg-[#FFFDF9] text-[#142320]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <p
                              className={`text-[11px] font-semibold truncate ${
                                isMine ? 'text-[#E5B567]' : 'text-[#145C52]'
                              }`}
                            >
                              {isMine ? 'You' : note.author}
                              {!isMine && roleTag ? ` · ${roleTag}` : ''}
                              {' · '}
                              {note.category}
                            </p>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <time
                                title={fullTooltip}
                                className={`font-mono text-[11px] tabular-nums mr-0.5 ${
                                  isMine ? 'text-[#D6ECE7]' : 'text-[#61756F]'
                                }`}
                              >
                                {exactTime}
                              </time>
                              <ReadAloudButton
                                text={spokenNoteText}
                                lang={language}
                                label={voiceCopy.readNoteLabel}
                                stopLabel={voiceCopy.stopReadingLabel}
                                iconOnly
                                tone={isMine ? 'inverted' : 'default'}
                              />
                              {canDelete && (
                                <button
                                  type="button"
                                  disabled={deletingId === note.id}
                                  onClick={() => void handleDelete(note.id)}
                                  aria-label="Delete care note"
                                  className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors disabled:opacity-50 cursor-pointer ${
                                    isMine
                                      ? 'text-[#D6ECE7] hover:bg-[#0E473F] hover:text-white'
                                      : 'text-[#61756F] hover:bg-[#FDF0EE] hover:text-[#C83E37]'
                                  }`}
                                >
                                  {deletingId === note.id ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          <p
                            className={`whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed break-words ${
                              isMine ? 'text-[#FFFDF9]' : 'text-[#142320]'
                            }`}
                          >
                            {note.text}
                          </p>
                        </article>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Floating Jump-to-Latest Button when reading older notes */}
        {showJumpLatest && (
          <button
            type="button"
            onClick={() => scrollToLatest('smooth')}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 text-xs font-semibold text-[#145C52] shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            Jump to latest
          </button>
        )}
      </div>

      {/* Streamlined, Thumb-Friendly Composer */}
      <form
        onSubmit={handleSubmit}
        className={`border-t border-[#E2D9C8] bg-[#FFFDF9] space-y-2.5 ${
          compact ? 'px-3.5 pt-2.5 pb-3 pb-safe' : 'p-4 sm:px-5 sm:py-4'
        }`}
      >
        {/* One-tap Quick Updates for Effortless Care Logging */}
        {composerMode === 'care-note' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_CARE_PHRASES.map((phrase) => (
              <button
                key={phrase.label}
                type="button"
                onClick={() => handleQuickPhrase(phrase)}
                className="min-h-[32px] shrink-0 rounded-lg border border-[#E2D9C8] bg-[#F7F3EC] px-2.5 text-xs font-medium text-[#3D524C] hover:border-[#145C52] hover:text-[#145C52] transition-colors whitespace-nowrap cursor-pointer"
              >
                + {phrase.label}
              </button>
            ))}
          </div>
        )}

        {/* Single-Row Mode Switcher + Topic Selector */}
        <div className="flex items-center gap-2 overflow-x-auto">
          <div
            role="group"
            aria-label="Journal entry type"
            className="inline-flex shrink-0 rounded-lg border border-[#E2D9C8] bg-[#F7F3EC] p-0.5"
          >
            <button
              type="button"
              onClick={() => setComposerMode('care-note')}
              aria-pressed={composerMode === 'care-note'}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                composerMode === 'care-note'
                  ? 'bg-[#145C52] text-[#FFFDF9]'
                  : 'text-[#3D524C] hover:text-[#142320]'
              }`}
            >
              <MessageSquareText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Note
            </button>
            <button
              type="button"
              onClick={() => setComposerMode('shift-handover')}
              aria-pressed={composerMode === 'shift-handover'}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                composerMode === 'shift-handover'
                  ? 'bg-[#9A6316] text-[#FFFDF9]'
                  : 'text-[#3D524C] hover:text-[#142320]'
              }`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Handover
            </button>
          </div>

          {composerMode === 'care-note' && (
            <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Note topic">
              {CARE_NOTE_TOPICS.map((item) => {
                const selected = topic === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    aria-pressed={selected}
                    className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'border border-[#145C52] bg-[#E6F1ED] text-[#145C52]'
                        : 'border border-[#E2D9C8] bg-[#FFFDF9] text-[#3D524C] hover:border-[#145C52]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Shift Handover Details Strip */}
        {composerMode === 'shift-handover' && (
          <div className="rounded-xl border border-[#E8D1A7] bg-[#FBF2E1] px-3 py-2.5 space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-xs font-semibold text-[#9A6316] shrink-0 mr-0.5">Shift:</span>
              {SHIFT_WINDOWS.map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setShiftWindow(win)}
                  aria-pressed={shiftWindow === win}
                  className={`min-h-[32px] shrink-0 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    shiftWindow === win
                      ? 'bg-[#9A6316] text-[#FFFDF9]'
                      : 'border border-[#E8D1A7] bg-[#FFFDF9] text-[#3D524C] hover:border-[#9A6316]'
                  }`}
                >
                  {win}
                </button>
              ))}
            </div>

            <label className="flex items-start gap-2 text-xs text-[#3D524C] cursor-pointer">
              <input
                type="checkbox"
                checked={includeProgressSnapshot}
                onChange={(e) => setIncludeProgressSnapshot(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#CFC4AE] accent-[#145C52]"
              />
              <span>Include today&apos;s progress ({progressSnapshot})</span>
            </label>
          </div>
        )}

        {/* Messaging-App Side-by-Side Auto-Growing Input + Send Button */}
        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor={compact ? 'drawer-family-input' : 'family-journal-input'} className="sr-only">
              {composerMode === 'shift-handover'
                ? 'Write shift handover notes'
                : 'Write a family care note'}
            </label>
            <textarea
              ref={textareaRef}
              id={compact ? 'drawer-family-input' : 'family-journal-input'}
              rows={1}
              maxLength={2000}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                composerMode === 'shift-handover'
                  ? `${shiftWindow} handover: medicines given, meals, what to watch next...`
                  : 'Write a quick update for family...'
              }
              className="block w-full min-h-[44px] max-h-[112px] resize-none rounded-xl border border-[#CFC4AE] bg-[#F7F3EC] px-3.5 py-2.5 text-sm leading-snug text-[#142320] placeholder:text-[#61756F] focus:bg-[#FFFDF9]"
            />
          </div>

          <button
            type="submit"
            disabled={sending || !messageText.trim()}
            aria-label={
              composerMode === 'shift-handover' ? 'Post shift handover' : 'Send care note'
            }
            className={`inline-flex h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold text-[#FFFDF9] transition-colors disabled:opacity-45 whitespace-nowrap cursor-pointer ${
              composerMode === 'shift-handover'
                ? 'bg-[#9A6316] hover:bg-[#7D4F11]'
                : 'bg-[#145C52] hover:bg-[#0E473F]'
            }`}
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span className={compact ? 'sr-only sm:not-sr-only' : ''}>
              {sending ? 'Sending' : composerMode === 'shift-handover' ? 'Post' : 'Send'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
