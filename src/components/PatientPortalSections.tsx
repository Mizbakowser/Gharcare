import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Edit3,
  Eye,
  FileImage,
  FileText,
  FileUp,
  FolderOpen,
  History,
  KeyRound,
  Loader2,
  MessageSquareText,
  Package,
  Pill,
  ShieldCheck,
  Stethoscope,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ASK_DOCTOR_LABEL,
  type ActiveReminderAlert,
  type AskBeforeLeavingItem,
  type CareAlert,
  type CaregiverLinkRecord,
  type CaregiverNote,
  type DischargeSummary,
  type HomeNurseRequestRecord,
  type InviteRecord,
  type LinkedCaregiverRecord,
  type PageId,
  type ReminderActionStatus,
  type ReminderScheduleRecord,
  type UserProfile,
} from '../types/gharcare';
import { getEffectiveSupply } from './MedicationRefillTracker';
import { EmptyState } from './StatePanels';

/* ============================================================================
   1. Patient Profile Banner (inline editable display name synced to Firestore)
   ============================================================================ */

interface PatientProfileCardProps {
  userProfile: UserProfile | null;
  summary: DischargeSummary;
  hasConfirmedSummary: boolean;
  onUpdateDisplayName?: (nextName: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function PatientProfileCard({
  userProfile,
  summary,
  hasConfirmedSummary,
  onUpdateDisplayName,
  onNavigate,
}: PatientProfileCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(userProfile?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const initials = (userProfile?.displayName || summary.patientName || 'G')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDisplayName) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      setNameError('Please enter your name.');
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      await onUpdateDisplayName(trimmed);
      setEditing(false);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Could not update display name.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <section
      aria-label="Patient profile"
      className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F3] border border-[#B7E1DC] font-display text-sm font-bold text-[#0D6E6E]">
            {initials || <User className="h-5 w-5" aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            {editing ? (
              <form onSubmit={(e) => void handleSaveName(e)} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={120}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  aria-label="Your display name"
                  className="min-h-[38px] w-full sm:w-56 rounded-lg border border-[#0D6E6E] bg-[#FFFFFF] px-3 text-sm text-[#0F2537]"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#0D6E6E] px-3 text-xs font-semibold text-white hover:bg-[#095555] disabled:opacity-50 cursor-pointer"
                >
                  {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setNameError(null);
                  }}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-[#C2D9D3] px-2.5 text-xs font-semibold text-[#5B7083] hover:text-[#0F2537] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {nameError && <p className="w-full text-xs font-semibold text-[#D14338]">{nameError}</p>}
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="font-display text-base font-semibold text-[#0F2537] truncate">
                  {summary.patientName}
                </h2>
                {userProfile && (
                  <span className="text-xs font-semibold text-[#0D6E6E]">
                    · {userProfile.role === 'caregiver' ? 'Family Caregiver' : 'Patient Portal'}
                  </span>
                )}
                {userProfile && onUpdateDisplayName && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(userProfile.displayName);
                      setEditing(true);
                    }}
                    aria-label="Edit display name"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5B7083] hover:text-[#0D6E6E] cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" aria-hidden="true" />
                    Edit
                  </button>
                )}
              </div>
            )}

            <p className="text-xs text-[#5B7083] break-words">
              {summary.hospitalName || 'Hospital discharge care'} · Discharged{' '}
              <span className="font-mono text-[#0F2537] tabular-nums">{summary.dischargeDate}</span>
              {userProfile?.email ? ` · ${userProfile.email}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              hasConfirmedSummary && !summary.isSample ? 'text-[#0D6E6E]' : 'text-[#B45309]'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            {hasConfirmedSummary && !summary.isSample
              ? 'Confirmed Care Plan'
              : 'Sample Preview Active'}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#DCEAE6]">|</span>
          <button
            type="button"
            onClick={() => onNavigate('privacy-controls')}
            className="text-xs font-semibold text-[#344B5E] hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
          >
            Privacy &amp; Data
          </button>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   2. Patient-Caregiver Connections Card (Real Firestore Invites & RBAC Links)
   ============================================================================ */

interface CaregiverConnectionsCardProps {
  userProfile: UserProfile | null;
  linkedCaregivers: LinkedCaregiverRecord[];
  linkedPatients: CaregiverLinkRecord[];
  activePatientId: string | null;
  invites: InviteRecord[];
  inviteBusy?: boolean;
  inviteError?: string | null;
  onCreateInvite?: () => Promise<void>;
  onSelectPatient?: (patientId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function CaregiverConnectionsCard({
  userProfile,
  linkedCaregivers,
  linkedPatients,
  activePatientId,
  invites,
  inviteBusy = false,
  inviteError = null,
  onCreateInvite,
  onSelectPatient,
  onNavigate,
}: CaregiverConnectionsCardProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const activeInvites = invites.filter((inv) => inv.status === 'active');

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-labelledby="caregiver-connections-heading"
      className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#EBF5F2] pb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <Users className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
          <h2
            id="caregiver-connections-heading"
            className="font-display text-base font-semibold text-[#0F2537] truncate"
          >
            Patient-Caregiver Connections
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('caregiver')}
          className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
        >
          Manage access
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {!userProfile ? (
        <p className="text-sm text-[#5B7083]">
          Sign in with Google to generate one-time caregiver invite codes or link to a family member&apos;s care plan with permission-based access.
        </p>
      ) : userProfile.role === 'patient' ? (
        <div className="space-y-4">
          {linkedCaregivers.length > 0 ? (
            <ul className="divide-y divide-[#EBF5F2]">
              {linkedCaregivers.map((cg) => (
                <li
                  key={cg.caregiverId}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F2537] truncate">{cg.caregiverName}</p>
                    <p className="text-xs text-[#5B7083]">
                      Authorised family caregiver · Shared care plan &amp; alerts
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D6E6E] shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Connected
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#5B7083]">
              No family caregivers are connected yet. Only caregivers who redeem your one-time invite code can view your discharge summary and reminders.
            </p>
          )}

          {activeInvites.length > 0 && (
            <div className="rounded-xl border border-[#B7E1DC] bg-[#E6F5F3]/70 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#095555]">
                Active one-time invite code{activeInvites.length > 1 ? 's' : ''}
              </p>
              <div className="space-y-2">
                {activeInvites.slice(0, 2).map((inv) => (
                  <div
                    key={inv.code}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#DCEAE6] bg-[#FFFFFF] px-3 py-2"
                  >
                    <span className="font-mono text-sm font-bold tracking-wider text-[#0F2537]">
                      {inv.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(inv.code)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#E6F5F3] px-2.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] transition-colors cursor-pointer"
                    >
                      {copiedCode === inv.code ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {inviteError && (
            <p role="alert" className="text-xs font-semibold text-[#D14338]">
              {inviteError}
            </p>
          )}

          {onCreateInvite && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={inviteBusy}
                onClick={() => void onCreateInvite()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#095555] disabled:opacity-55 transition-colors whitespace-nowrap cursor-pointer"
              >
                {inviteBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                {inviteBusy ? 'Creating code...' : 'Invite Caregiver'}
              </button>
              <span className="text-xs text-[#5B7083]">
                Generates a secure 8-character one-time code
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {linkedPatients.length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#5B7083]">
                Authorised patient workspace{linkedPatients.length > 1 ? 's' : ''} ({linkedPatients.length})
              </p>
              <ul className="divide-y divide-[#EBF5F2]">
                {linkedPatients.map((lp) => {
                  const isSelected = lp.patientId === activePatientId;
                  return (
                    <li
                      key={lp.patientId}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="font-semibold text-[#0F2537] truncate">
                        {lp.patientName}
                      </span>
                      {isSelected ? (
                        <span className="text-xs font-semibold text-[#0D6E6E] shrink-0">
                          Active
                        </span>
                      ) : onSelectPatient ? (
                        <button
                          type="button"
                          onClick={() => onSelectPatient(lp.patientId)}
                          className="text-xs font-semibold text-[#0D6E6E] hover:underline shrink-0 cursor-pointer"
                        >
                          Switch
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-[#5B7083]">
              No linked patient yet. Ask your family member to generate a one-time invite code, then enter it in the Caregiver Hub.
            </p>
          )}
          <button
            type="button"
            onClick={() => onNavigate('caregiver')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-3.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] transition-colors cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Redeem invite code
          </button>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   3. Discharge Summary Library Panel (Firestore-backed list + inline viewer)
   ============================================================================ */

interface SummaryLibraryPanelProps {
  activeSummary: DischargeSummary;
  savedSummaries: DischargeSummary[];
  canDeleteSummary: boolean;
  onSelectSummary?: (summaryId: string) => Promise<void>;
  onDeleteSummary?: (summaryId: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function SummaryLibraryPanel({
  activeSummary,
  savedSummaries,
  canDeleteSummary,
  onSelectSummary,
  onDeleteSummary,
  onNavigate,
}: SummaryLibraryPanelProps) {
  const [inspectId, setInspectId] = useState<string | null>(activeSummary.id);
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  const items = savedSummaries.length > 0 ? savedSummaries : [activeSummary];

  const handleSelect = async (id: string) => {
    if (!onSelectSummary) return;
    setSwitchingId(id);
    setPanelError(null);
    try {
      await onSelectSummary(id);
      setInspectId(id);
    } catch {
      setPanelError('Could not switch active summary right now.');
    } finally {
      setSwitchingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!onDeleteSummary) return;
    setDeletingId(id);
    setPanelError(null);
    try {
      await onDeleteSummary(id);
      if (inspectId === id) setInspectId(null);
    } catch {
      setPanelError('Could not delete that summary right now.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0F2537]">
            Discharge Summary Library
          </h2>
          <p className="text-sm text-[#5B7083]">
            All confirmed discharge documents saved to your private Firestore workspace, with original text/image previews and extracted instructions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0D6E6E] px-4 text-sm font-semibold text-white hover:bg-[#095555] transition-colors whitespace-nowrap cursor-pointer"
        >
          <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          Upload new PDF or image
        </button>
      </div>

      {panelError && (
        <p role="alert" className="rounded-xl border border-[#F9C9C4] bg-[#FFF2F0] px-4 py-3 text-sm font-semibold text-[#9E241C]">
          {panelError}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No discharge summaries saved yet"
          description="Upload a hospital discharge PDF or photo to extract medicines, follow-up visits, and warning signs after your review."
          action={
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0D6E6E] px-4 text-sm font-semibold text-white hover:bg-[#0A5A5A] transition-colors cursor-pointer"
            >
              <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              Upload discharge summary
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((docItem) => {
            const isActive = docItem.id === activeSummary.id;
            const isExpanded = inspectId === docItem.id;
            const unclearMedCount = docItem.medications.filter(
              (m) =>
                m.name === ASK_DOCTOR_LABEL ||
                m.dose === ASK_DOCTOR_LABEL ||
                m.timingLabel === ASK_DOCTOR_LABEL
            ).length;
            const savedDate = docItem.updatedAtMs
              ? new Date(docItem.updatedAtMs).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : docItem.dischargeDate;

            return (
              <article
                key={docItem.id}
                className={`rounded-2xl border bg-[#FFFFFF] p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,37,55,0.03)] ${
                  isActive ? 'border-[#0D6E6E]' : 'border-[#DCEAE6]'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {docItem.sourceType === 'image' ? (
                        <FileImage className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                      )}
                      <h3 className="font-display text-base font-semibold text-[#0F2537] break-words">
                        {docItem.patientName}
                      </h3>
                      {isActive && (
                        <span className="text-xs font-semibold text-[#0D6E6E]">
                          · Active Care Plan
                        </span>
                      )}
                      {docItem.isSample && (
                        <span className="text-xs font-semibold text-[#B45309]">
                          · Sample
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5B7083] break-words tabular-nums">
                      {docItem.hospitalName || 'Discharge summary'} · {savedDate} ·{' '}
                      {docItem.medications.length} medicines · {docItem.followUps.length} follow-ups ·{' '}
                      {docItem.warningSigns.length} warning signs
                      {docItem.fileName ? ` · ${docItem.fileName}` : ''}
                    </p>
                    {unclearMedCount > 0 && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {unclearMedCount} medicine{unclearMedCount === 1 ? '' : 's'} still marked &ldquo;Ask your doctor&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectId(isExpanded ? null : docItem.id)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {isExpanded ? 'Hide document' : 'Inspect document'}
                    </button>

                    {!isActive && onSelectSummary && savedSummaries.length > 0 && (
                      <button
                        type="button"
                        disabled={switchingId === docItem.id}
                        onClick={() => void handleSelect(docItem.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-3 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {switchingId === docItem.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        Set active
                      </button>
                    )}

                    {canDeleteSummary && !isActive && onDeleteSummary && savedSummaries.length > 0 && (
                      <button
                        type="button"
                        disabled={deletingId === docItem.id}
                        onClick={() => void handleDelete(docItem.id)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#D14338] hover:bg-[#FFF2F0] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {deletingId === docItem.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="grid grid-cols-1 gap-5 border-t border-[#EBF5F2] pt-4 lg:grid-cols-12">
                    {/* Extracted Instructions Preview */}
                    <div className="lg:col-span-6 space-y-3">
                      <p className="text-xs font-semibold text-[#0D6E6E]">
                        AI-extracted &amp; confirmed instructions
                      </p>
                      <p className="text-sm leading-relaxed text-[#344B5E]">
                        {docItem.plainOverview}
                      </p>
                      {docItem.medications.length > 0 && (
                        <ul className="divide-y divide-[#EBF5F2] rounded-xl border border-[#DCEAE6] bg-[#F4FAF8]/60 px-3.5">
                          {docItem.medications.map((m) => (
                            <li key={m.id} className="py-2.5 text-xs space-y-0.5">
                              <p className="font-semibold text-[#0F2537]">
                                {m.name} · <span className="font-normal text-[#344B5E]">{m.dose}</span>
                              </p>
                              <p className="text-[#5B7083]">{m.timingLabel}</p>
                              {m.sourceLine && (
                                <p className="font-mono text-[11px] text-[#5B7083] break-words">
                                  Source: &ldquo;{m.sourceLine}&rdquo;
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Original Uploaded Document / Verbatim Text */}
                    <div className="lg:col-span-6 space-y-3">
                      <p className="text-xs font-semibold text-[#344B5E]">
                        Original document &amp; verbatim source text
                      </p>
                      {docItem.imagePreviewDataUrl && (
                        <img
                          src={docItem.imagePreviewDataUrl}
                          alt={`Original document preview for ${docItem.patientName}`}
                          className="max-h-60 w-full rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] object-contain p-2"
                        />
                      )}
                      {docItem.rawText.trim() ? (
                        <pre className="max-h-64 overflow-y-auto rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[#0F2537]">
                          {docItem.rawText}
                        </pre>
                      ) : (
                        <p className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-3.5 text-xs text-[#5B7083]">
                          No verbatim text stored for this summary.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   4. Notification Centre Panel (Reminders + Alerts + Refills + Safety + Chat)
   ============================================================================ */

interface NotificationCentrePanelProps {
  summary: DischargeSummary;
  alerts: CareAlert[];
  activeReminderAlerts: ActiveReminderAlert[];
  askBeforeLeavingItems: AskBeforeLeavingItem[];
  unreadChatCount: number;
  onAcknowledgeAlert?: (alertId: string) => Promise<void>;
  onReminderAction?: (alert: ActiveReminderAlert, status: ReminderActionStatus) => Promise<void> | void;
  onOpenChatDrawer?: () => void;
  onOpenAskBeforeLeaving: () => void;
  onNavigate: (page: PageId) => void;
}

export function NotificationCentrePanel({
  summary,
  alerts,
  activeReminderAlerts,
  askBeforeLeavingItems,
  unreadChatCount,
  onAcknowledgeAlert,
  onReminderAction,
  onOpenChatDrawer,
  onOpenAskBeforeLeaving,
  onNavigate,
}: NotificationCentrePanelProps) {
  const [ackingId, setAckingId] = useState<string | null>(null);
  const openAlerts = alerts.filter((a) => !a.acknowledged);
  const acknowledgedAlerts = alerts.filter((a) => a.acknowledged).slice(0, 5);
  const lowSupplyMeds = summary.medications.filter((m) => getEffectiveSupply(m).isLow);
  const unresolvedAsk = askBeforeLeavingItems.filter(
    (item) => (!item.summaryId || item.summaryId === summary.id) && item.status === 'unresolved'
  );
  const uncertainMeds = summary.medications.filter(
    (m) =>
      m.name === ASK_DOCTOR_LABEL ||
      m.dose === ASK_DOCTOR_LABEL ||
      m.timingLabel === ASK_DOCTOR_LABEL
  );

  const totalActionable =
    activeReminderAlerts.length +
    openAlerts.length +
    lowSupplyMeds.length +
    unresolvedAsk.length +
    uncertainMeds.length +
    (unreadChatCount > 0 ? 1 : 0);

  const handleAck = async (alertId: string) => {
    if (!onAcknowledgeAlert) return;
    setAckingId(alertId);
    try {
      await onAcknowledgeAlert(alertId);
    } finally {
      setAckingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0F2537]">
            Notification Centre
          </h2>
          <p className="text-sm text-[#5B7083]">
            Live reminders, caregiver problem alerts, low-supply refills, medical verification flags, and unread family messages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('reminders')}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors whitespace-nowrap cursor-pointer"
        >
          Reminder settings
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {totalActionable === 0 && acknowledgedAlerts.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="You have no overdue reminders, unacknowledged alerts, low-supply refill warnings, or unread family messages right now."
          action={
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#C2D9D3] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F2537] hover:border-[#0D6E6E] hover:text-[#0D6E6E] transition-colors cursor-pointer"
            >
              Manage reminder schedule
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Due Reminders */}
          {activeReminderAlerts.map((rem) => (
            <div
              key={rem.alertKey}
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                rem.phase === 'due'
                  ? 'border-[#F9C9C4] bg-[#FFF2F0]'
                  : 'border-[#B7E1DC] bg-[#E6F5F3]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      rem.phase === 'due' ? 'text-[#D14338]' : 'text-[#0D6E6E]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2537] break-words">
                      {rem.title}
                    </p>
                    <p className="text-xs text-[#344B5E] break-words">{rem.subtitle}</p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-[#0F2537] shrink-0">
                  {rem.scheduledTime}
                </span>
              </div>
              {onReminderAction && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onReminderAction(rem, 'taken')}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0D6E6E] px-3 text-xs font-semibold text-white hover:bg-[#095555] cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark taken
                  </button>
                  <button
                    type="button"
                    onClick={() => void onReminderAction(rem, 'snoozed')}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F2537] hover:bg-[#F4FAF8] cursor-pointer"
                  >
                    Snooze 10m
                  </button>
                  <button
                    type="button"
                    onClick={() => void onReminderAction(rem, 'skipped')}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 text-xs font-semibold text-[#5B7083] hover:text-[#0F2537] cursor-pointer"
                  >
                    Skip
                  </button>
                </div>
              )}
            </div>
          ))}

          {/* Unacknowledged Care Alerts */}
          {openAlerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-2xl border border-[#F9C9C4] bg-[#FFF2F0] p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D14338]" aria-hidden="true" />
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-[#9E241C] break-words">
                    Reported alert: {alert.reportedItem}
                  </p>
                  {alert.details && (
                    <p className="text-xs text-[#7F1D1D] break-words">{alert.details}</p>
                  )}
                  <p className="text-xs text-[#9E241C]/80">
                    Reported by {alert.reportedByName} ·{' '}
                    {new Date(alert.createdAtMs).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
              {onAcknowledgeAlert && (
                <button
                  type="button"
                  disabled={ackingId === alert.id}
                  onClick={() => void handleAck(alert.id)}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#D14338] px-3.5 text-xs font-semibold text-white hover:bg-[#B8352B] disabled:opacity-55 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {ackingId === alert.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  Acknowledge
                </button>
              )}
            </div>
          ))}

          {/* Low-Supply Medication Refills */}
          {lowSupplyMeds.length > 0 && (
            <div className="rounded-2xl border border-[#F3D8A8] bg-[#FEF8EC] p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 min-w-0">
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#78350F]">
                    Low medication supply ({lowSupplyMeds.length})
                  </p>
                  <p className="text-xs text-[#6B3F0B] break-words">
                    {lowSupplyMeds
                      .map((m) => {
                        const s = getEffectiveSupply(m);
                        return `${m.name} (${s.remaining} ${s.unit} left)`;
                      })
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[#E8C98F] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#78350F] hover:bg-[#FEF3C7] transition-colors whitespace-nowrap cursor-pointer"
              >
                Order refill
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Unresolved Medical Safety Questions */}
          {(unresolvedAsk.length > 0 || uncertainMeds.length > 0) && (
            <div className="rounded-2xl border border-[#F3D8A8] bg-[#FFFFFF] p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 min-w-0">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F2537]">
                    Items needing doctor or pharmacist verification
                  </p>
                  <p className="text-xs text-[#5B7083]">
                    {uncertainMeds.length > 0
                      ? `${uncertainMeds.length} medicine field(s) marked "Ask your doctor". `
                      : ''}
                    {unresolvedAsk.length > 0
                      ? `${unresolvedAsk.length} open question(s) in Ask Before You Leave.`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAskBeforeLeaving}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[#C2D9D3] bg-[#F4FAF8] px-3.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#E6F5F3] transition-colors whitespace-nowrap cursor-pointer"
              >
                Review list
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Unread Family Chat */}
          {unreadChatCount > 0 && (
            <div className="rounded-2xl border border-[#B7E1DC] bg-[#E6F5F3]/70 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 min-w-0">
                <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#0F2537]">
                    {unreadChatCount} unread family care message{unreadChatCount === 1 ? '' : 's'}
                  </p>
                  <p className="text-xs text-[#344B5E]">
                    Check recent shift handovers and family notes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => (onOpenChatDrawer ? onOpenChatDrawer() : onNavigate('caregiver'))}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-[#0D6E6E] px-3.5 text-xs font-semibold text-white hover:bg-[#095555] transition-colors whitespace-nowrap cursor-pointer"
              >
                Open Family Chat
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Recently Acknowledged Alerts */}
          {acknowledgedAlerts.length > 0 && (
            <div className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-4 sm:p-5 space-y-3">
              <p className="text-xs font-semibold text-[#5B7083]">
                Recently acknowledged alerts
              </p>
              <ul className="divide-y divide-[#EBF5F2]">
                {acknowledgedAlerts.map((a) => (
                  <li key={a.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#344B5E] break-words">
                      {a.reportedItem} — reported by {a.reportedByName}
                    </span>
                    <span className="text-[#0D6E6E] font-semibold shrink-0">Acknowledged</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   5. Care History Timeline Panel (100% Real Firestore Event Log)
   ============================================================================ */

type CareHistoryFilter = 'all' | 'medications' | 'summaries' | 'alerts' | 'notes' | 'visits';

interface CareHistoryEvent {
  id: string;
  category: Exclude<CareHistoryFilter, 'all'>;
  timestampMs: number;
  title: string;
  detail: string;
  actor?: string;
  tone: 'teal' | 'amber' | 'coral' | 'slate';
}

interface CareHistoryPanelProps {
  savedSummaries: DischargeSummary[];
  reminderSchedule: ReminderScheduleRecord | null;
  notes: CaregiverNote[];
  alerts: CareAlert[];
  homeNurseRequests: HomeNurseRequestRecord[];
  askBeforeLeavingItems: AskBeforeLeavingItem[];
}

export function CareHistoryPanel({
  savedSummaries,
  reminderSchedule,
  notes,
  alerts,
  homeNurseRequests,
  askBeforeLeavingItems,
}: CareHistoryPanelProps) {
  const [filter, setFilter] = useState<CareHistoryFilter>('all');

  const events = useMemo<CareHistoryEvent[]>(() => {
    const list: CareHistoryEvent[] = [];

    for (const s of savedSummaries) {
      const ts = s.updatedAtMs ?? s.createdAtMs ?? 0;
      list.push({
        id: `sum_${s.id}`,
        category: 'summaries',
        timestampMs: ts,
        title: s.isSample
          ? `Loaded sample summary: ${s.patientName}`
          : `Confirmed discharge summary: ${s.patientName}`,
        detail: `${s.hospitalName || 'Uploaded document'} · ${s.medications.length} medicines, ${s.followUps.length} follow-ups`,
        tone: 'teal',
      });
    }

    if (reminderSchedule?.dailyLogs) {
      for (const log of reminderSchedule.dailyLogs) {
        const parsedMs = Date.parse(log.actedAtIso);
        list.push({
          id: `rem_${log.occurrenceKey}_${log.actedAtIso}`,
          category: 'medications',
          timestampMs: Number.isFinite(parsedMs) ? parsedMs : 0,
          title: `${log.title} — ${log.status === 'taken' ? 'Marked taken' : log.status === 'snoozed' ? 'Snoozed' : 'Skipped'}`,
          detail: `Scheduled ${log.scheduledDate} at ${log.scheduledTime}`,
          tone: log.status === 'taken' ? 'teal' : log.status === 'snoozed' ? 'amber' : 'slate',
        });
      }
    }

    for (const n of notes) {
      list.push({
        id: `note_${n.id}`,
        category: 'notes',
        timestampMs: n.createdAtMs ?? 0,
        title: `${n.category}: ${n.entryType === 'shift-handover' ? 'Shift handover' : 'Family care note'}`,
        detail: n.text,
        actor: n.author,
        tone: 'slate',
      });
    }

    for (const a of alerts) {
      list.push({
        id: `alert_${a.id}`,
        category: 'alerts',
        timestampMs: a.createdAtMs ?? 0,
        title: `Symptom / Problem reported: ${a.reportedItem}`,
        detail: a.details || (a.acknowledged ? 'Acknowledged by care team' : 'Pending acknowledgement'),
        actor: a.reportedByName,
        tone: a.acknowledged ? 'amber' : 'coral',
      });
    }

    for (const req of homeNurseRequests) {
      list.push({
        id: `nurse_${req.id}`,
        category: 'visits',
        timestampMs: req.updatedAtMs ?? req.createdAtMs ?? 0,
        title: `Home nurse request (${req.status}) · ${req.nurseName}`,
        detail: `${req.careType.replace('-', ' ')} on ${req.visitDate} at ${req.visitTime} (${req.area})`,
        actor: req.createdByName,
        tone: req.status === 'Completed' ? 'teal' : 'slate',
      });
    }

    for (const q of askBeforeLeavingItems) {
      if (q.status === 'clarified' && q.clarifiedAtMs) {
        list.push({
          id: `ask_${q.id}`,
          category: 'notes',
          timestampMs: q.clarifiedAtMs,
          title: `Doctor question clarified`,
          detail: `${q.question}${q.clarifiedNote ? ` — Note: ${q.clarifiedNote}` : ''}`,
          actor: q.clarifiedByName,
          tone: 'teal',
        });
      }
    }

    list.sort((a, b) => b.timestampMs - a.timestampMs);
    return list;
  }, [savedSummaries, reminderSchedule, notes, alerts, homeNurseRequests, askBeforeLeavingItems]);

  const filtered = filter === 'all' ? events : events.filter((e) => e.category === filter);

  const filterTabs: Array<{ id: CareHistoryFilter; label: string }> = [
    { id: 'all', label: `All (${events.length})` },
    { id: 'medications', label: 'Medications' },
    { id: 'summaries', label: 'Summaries' },
    { id: 'alerts', label: 'Alerts' },
    { id: 'notes', label: 'Notes' },
    { id: 'visits', label: 'Home Nurse' },
  ];

  const getIcon = (cat: CareHistoryEvent['category']) => {
    switch (cat) {
      case 'medications':
        return <Pill className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />;
      case 'summaries':
        return <FileText className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />;
      case 'alerts':
        return <AlertTriangle className="h-4 w-4 text-[#D14338]" aria-hidden="true" />;
      case 'visits':
        return <Stethoscope className="h-4 w-4 text-[#0D6E6E]" aria-hidden="true" />;
      default:
        return <MessageSquareText className="h-4 w-4 text-[#5B7083]" aria-hidden="true" />;
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-semibold text-[#0F2537]">
          Care History
        </h2>
        <p className="text-sm text-[#5B7083]">
          Chronological audit trail of confirmed discharge summaries, logged medication doses, symptom alerts, family handovers, and nurse visits.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-1.5">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#0D6E6E] text-white'
                  : 'text-[#5B7083] hover:bg-[#F4FAF8] hover:text-[#0F2537]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No care history entries yet"
          description="As you confirm discharge summaries, log medicine doses, report symptoms, or post family care notes, they will appear here automatically."
        />
      ) : (
        <ol className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] divide-y divide-[#EBF5F2] shadow-[0_1px_2px_rgba(15,37,55,0.03)]">
          {filtered.slice(0, 60).map((evt) => (
            <li key={evt.id} className="flex items-start gap-3.5 px-5 py-4">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F4FAF8] border border-[#DCEAE6]">
                {getIcon(evt.category)}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F2537] break-words">
                    {evt.title}
                  </p>
                  {evt.timestampMs > 0 && (
                    <time className="font-mono text-xs text-[#5B7083] tabular-nums shrink-0">
                      {new Date(evt.timestampMs).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </time>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-[#344B5E] break-words leading-relaxed">
                  {evt.detail}
                </p>
                {evt.actor && (
                  <p className="text-xs text-[#5B7083]">Recorded by {evt.actor}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ============================================================================
   6. Upcoming Follow-Up Appointments Card (for Patient Dashboard Overview)
   ============================================================================ */

export function UpcomingFollowUpsCard({
  summary,
  onNavigate,
}: {
  summary: DischargeSummary;
  onNavigate: (page: PageId) => void;
}) {
  return (
    <section
      aria-labelledby="upcoming-followups-heading"
      className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-4 shadow-[0_1px_2px_rgba(15,37,55,0.03)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#EBF5F2] pb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <Calendar className="h-4 w-4 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
          <h2
            id="upcoming-followups-heading"
            className="font-display text-base font-semibold text-[#0F2537] truncate"
          >
            Upcoming Follow-Up Appointments
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('reminders')}
          className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
        >
          Schedule alerts
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {summary.followUps.length === 0 ? (
        <p className="text-sm text-[#5B7083]">
          No follow-up appointments listed in the active discharge summary. Check your discharge paperwork or upload a new summary.
        </p>
      ) : (
        <ul className="divide-y divide-[#EBF5F2]">
          {summary.followUps.slice(0, 3).map((fu) => (
            <li key={fu.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#0F2537] break-words">
                  {fu.provider}
                </p>
                <span
                  className={`font-mono text-xs font-semibold shrink-0 ${
                    fu.when === ASK_DOCTOR_LABEL ? 'text-[#B45309]' : 'text-[#0D6E6E]'
                  }`}
                >
                  {fu.when}
                </span>
              </div>
              <p className="text-xs text-[#344B5E] break-words">
                {fu.specialty}
                {fu.location && fu.location !== ASK_DOCTOR_LABEL ? ` · ${fu.location}` : ''}
              </p>
              {fu.whatToBring.length > 0 && (
                <p className="text-xs text-[#5B7083] break-words">
                  Bring: {fu.whatToBring.slice(0, 2).join(', ')}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
