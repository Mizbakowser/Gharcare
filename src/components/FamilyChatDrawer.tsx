import { useEffect } from 'react';
import {
  ArrowRight,
  LogIn,
  MessageSquareText,
  Users,
  X,
} from 'lucide-react';
import type { CaregiverNote, UserProfile } from '../types/gharcare';
import { GLOBAL_VOICE_COPY, type AppLanguage } from '../utils/i18n';
import { FamilyCareJournal } from './FamilyCareJournal';

interface FamilyChatDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  nightMode?: boolean;
  language?: AppLanguage;
  unreadCount: number;
  authSignedIn: boolean;
  userProfile: UserProfile | null;
  activePatientId: string | null;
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
  onSignIn: () => void;
  onOpenCaregiverHub: () => void;
}

export function FamilyChatDrawer({
  open,
  onOpen,
  onClose,
  nightMode = false,
  language = 'en',
  unreadCount,
  authSignedIn,
  userProfile,
  activePatientId,
  patientName,
  notes,
  journalError,
  tasksDone,
  tasksTotal,
  shiftDone,
  shiftTotal,
  onAddNote,
  onDeleteNote,
  onSignIn,
  onOpenCaregiverHub,
}: FamilyChatDrawerProps) {
  const voiceCopy = GLOBAL_VOICE_COPY[language];

  // Lock background page scroll while drawer is open and support Escape key
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <>
      {/* Smooth Floating Family Chat Launcher Button */}
      <button
        type="button"
        onClick={onOpen}
        aria-hidden={open}
        tabIndex={open ? -1 : 0}
        aria-label={
          unreadCount > 0
            ? `Open ${voiceCopy.familyChatLabel} (${unreadCount} unread)`
            : `Open ${voiceCopy.familyChatLabel}`
        }
        className={`no-print no-read-aloud fixed right-3 bottom-[74px] lg:right-6 lg:bottom-6 z-30 inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-[0_10px_28px_-8px_rgba(17,42,38,0.45)] transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] cursor-pointer ${
          open
            ? 'pointer-events-none translate-y-2 scale-95 opacity-0'
            : 'pointer-events-auto translate-y-0 scale-100 opacity-100'
        } ${
          nightMode
            ? 'border border-[#2A4966] bg-[#132D42] text-[#EBF4F7] hover:bg-[#193B55]'
            : 'border border-[#0E473F] bg-[#145C52] text-[#FFFDF9] hover:bg-[#0E473F]'
        }`}
      >
        <MessageSquareText
          className={`h-[18px] w-[18px] shrink-0 ${
            nightMode ? 'text-[#2DD4BF]' : 'text-[#E5B567]'
          }`}
          strokeWidth={2.2}
          aria-hidden="true"
        />
        <span className="whitespace-nowrap">{voiceCopy.familyChatLabel}</span>
        {unreadCount > 0 && (
          <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[#C83E37] px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Smooth Slide-Up Bottom Sheet (Mobile) / Slide-Over Drawer (Desktop) */}
      <div
        aria-hidden={!open}
        className={`no-print no-read-aloud fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end transition-opacity duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 bg-[#112A26]/45 backdrop-blur-[2px]"
        />

        {/* Sheet Container */}
        <div
          role="dialog"
          aria-modal={open ? 'true' : undefined}
          aria-labelledby="family-chat-drawer-title"
          className={`relative z-10 flex w-full h-[88dvh] max-h-[88dvh] sm:h-full sm:max-h-none sm:max-w-[460px] flex-col overflow-hidden rounded-t-3xl sm:rounded-none sm:rounded-l-2xl border-t sm:border-t-0 sm:border-l border-[#E2D9C8] bg-[#FFFDF9] shadow-2xl transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            open
              ? 'translate-y-0 sm:translate-x-0'
              : 'translate-y-full sm:translate-y-0 sm:translate-x-full'
          }`}
        >
          {/* Mobile Grab Handle + Drawer Header */}
          <div className="bg-[#112A26] text-[#FAF7F1] border-b border-[#1F443E]">
            <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#3A685F]" />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C423B] text-[#E5B567]">
                  <MessageSquareText className="h-[18px] w-[18px]" strokeWidth={2.1} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="family-chat-drawer-title"
                    className="font-display text-base font-semibold leading-tight text-[#FAF7F1] truncate"
                  >
                    {voiceCopy.familyChatLabel}
                  </h2>
                  <p className="text-xs text-[#B4C9C3] truncate">
                    {activePatientId
                      ? `${patientName} · Live notes & handovers`
                      : 'Live family notes & shift handovers'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCaregiverHub();
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#2C5B53] bg-[#163530] px-2.5 text-xs font-semibold text-[#FAF7F1] hover:bg-[#1D433C] whitespace-nowrap cursor-pointer"
                >
                  Full view
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Family Care Chat"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#2C5B53] bg-[#163530] text-[#FAF7F1] hover:bg-[#1D433C] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 min-h-0 flex flex-col">
            {!authSignedIn || !userProfile ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F1ED] text-[#145C52]">
                  <MessageSquareText className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <h3 className="font-display text-lg font-semibold text-[#142320]">
                    Sign in to open Family Care Chat
                  </h3>
                  <p className="text-sm text-[#3D524C]">
                    Share real-time medicine updates, meal notes, and shift handovers with linked family caregivers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSignIn();
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#145C52] px-5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#0E473F] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Sign in with Google
                </button>
              </div>
            ) : !activePatientId ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF2E1] text-[#9A6316]">
                  <Users className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <h3 className="font-display text-lg font-semibold text-[#142320]">
                    Link a patient to start chatting
                  </h3>
                  <p className="text-sm text-[#3D524C]">
                    Enter your patient&apos;s 6-character share code in Caregiver Hub to join their live family chat journal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCaregiverHub();
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#145C52] px-5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#0E473F] cursor-pointer"
                >
                  Open Caregiver Hub
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <FamilyCareJournal
                compact
                language={language}
                userProfile={userProfile}
                patientName={patientName}
                notes={notes}
                journalError={journalError}
                tasksDone={tasksDone}
                tasksTotal={tasksTotal}
                shiftDone={shiftDone}
                shiftTotal={shiftTotal}
                onAddNote={onAddNote}
                onDeleteNote={onDeleteNote}
              />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
