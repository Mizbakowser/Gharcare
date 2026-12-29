import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  KeyRound,
  Loader2,
  MessageSquareText,
  Phone,
  PhoneCall,
  Plus,
  Stethoscope,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  type CareAlert,
  type CaregiverLinkRecord,
  type CaregiverNote,
  type DischargeSummary,
  type EmergencyContact,
  type InviteRecord,
  type LinkedCaregiverRecord,
  type PageId,
  type UserProfile,
} from '../types/gharcare';
import { FamilyCareJournal } from '../components/FamilyCareJournal';
import { SampleNotice } from '../components/SampleNotice';
import { RedeemInviteForm } from '../components/AuthPanel';
import { ErrorState } from '../components/StatePanels';
import { buildDayByDayPlan } from '../utils/carePlanDays';
import type { AppLanguage } from '../utils/i18n';

type CaregiverTab = 'overview' | 'log' | 'access';

interface CaregiverPageProps {
  userProfile: UserProfile;
  summary: DischargeSummary;
  language?: AppLanguage;
  checkedTasks: Record<string, boolean>;
  checkedShift: Record<string, boolean>;
  onToggleShift: (id: string) => void;
  notes: CaregiverNote[];
  notesError?: string | null;
  initialTab?: CaregiverTab;
  tabOpenSeq?: number;
  onAddNote: (
    note: Omit<CaregiverNote, 'id' | 'timestamp' | 'authorId' | 'createdAtMs'>
  ) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  contacts: EmergencyContact[];
  onAddContact: (contact: Omit<EmergencyContact, 'id' | 'createdBy'>) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  invites: InviteRecord[];
  linkedCaregivers: LinkedCaregiverRecord[];
  onCreateInvite: () => Promise<void>;
  onRevokeInvite: (code: string) => Promise<void>;
  onRevokeCaregiver: (caregiverId: string) => Promise<void>;
  linkedPatients: CaregiverLinkRecord[];
  activePatientId: string | null;
  onSelectPatient: (patientId: string) => void;
  onRedeemInvite: (code: string) => Promise<void>;
  onUnlinkSelf: (patientId: string) => Promise<void>;
  inviteBusy: boolean;
  inviteError: string | null;
  inviteSuccess: string | null;
  onNavigate: (page: PageId) => void;
  alerts: CareAlert[];
  alertsError?: string | null;
  onAcknowledgeAlert: (alertId: string) => Promise<void>;
  onOpenReportProblem: () => void;
}

export function CaregiverPage({
  userProfile,
  summary,
  language = 'en',
  checkedTasks,
  checkedShift,
  onToggleShift,
  notes,
  notesError,
  initialTab = 'log',
  tabOpenSeq = 0,
  onAddNote,
  onDeleteNote,
  contacts,
  onAddContact,
  onDeleteContact,
  invites,
  linkedCaregivers,
  onCreateInvite,
  onRevokeInvite,
  onRevokeCaregiver,
  linkedPatients,
  activePatientId,
  onSelectPatient,
  onRedeemInvite,
  onUnlinkSelf,
  inviteBusy,
  inviteError,
  inviteSuccess,
  onNavigate,
  alerts,
  alertsError,
  onAcknowledgeAlert,
  onOpenReportProblem,
}: CaregiverPageProps) {
  const [activeTab, setActiveTab] = useState<CaregiverTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, tabOpenSeq]);

  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);

  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingContact, setSavingContact] = useState(false);
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);

  const isPatient = userProfile.role === 'patient';
  const dayOnePlan = useMemo(() => buildDayByDayPlan(summary, 1)[0], [summary]);
  const tasksTotal = dayOnePlan ? dayOnePlan.items.length : summary.dailyTasks.length;
  const tasksDone = dayOnePlan
    ? dayOnePlan.items.filter((item) => checkedTasks[item.key]).length
    : summary.dailyTasks.filter((t) => checkedTasks[t.id]).length;
  const shiftDone = summary.shiftChecklist.filter((s) => checkedShift[s.id]).length;
  const unseenAlertCount = alerts.filter((a) => !a.acknowledged).length;

  const handleAddContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!contactName.trim() || !contactPhone.trim()) return;
    setSavingContact(true);
    try {
      await onAddContact({
        name: contactName.trim(),
        role: contactRole.trim() || 'Contact',
        phone: contactPhone.trim(),
      });
      setContactName('');
      setContactRole('');
      setContactPhone('');
      setShowAddContact(false);
    } catch {
      setFormError('Could not save that contact. Please try again.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContactClick = async (contactId: string) => {
    setFormError(null);
    try {
      await onDeleteContact(contactId);
    } catch {
      setFormError('Could not remove that contact right now. Please try again.');
    }
  };

  const handleMarkSeen = async (alertId: string) => {
    setFormError(null);
    setAcknowledgingId(alertId);
    try {
      await onAcknowledgeAlert(alertId);
    } catch {
      setFormError('Could not update that alert right now. Please try again.');
    } finally {
      setAcknowledgingId(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2500);
    } catch {
      setCopiedCode(null);
    }
  };

  const handleCopyHandoff = async () => {
    const latestNotes = notes
      .slice(0, 3)
      .map((n) => `- [${n.category}] ${n.text} (${n.author}, ${n.timestamp})`)
      .join('\n');

    const text = [
      `GharCare Family Update — ${summary.patientName}`,
      summary.isSample ? '(Made-up sample data)' : '',
      `Daily checklist: ${tasksDone} of ${tasksTotal} completed`,
      `Caregiver shift steps: ${shiftDone} of ${summary.shiftChecklist.length} completed`,
      latestNotes ? `\nRecent notes:\n${latestNotes}` : '',
      `\nReminder: This app explains a doctor's instructions. It does not diagnose or change treatment.`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  const tabs: Array<{ id: CaregiverTab; label: string }> = [
    {
      id: 'log',
      label: `Family Chat Journal (${notes.length})`,
    },
    {
      id: 'overview',
      label:
        unseenAlertCount > 0
          ? `Overview & Alerts (${unseenAlertCount})`
          : 'Overview & Alerts',
    },
    {
      id: 'access',
      label: 'Access & Contacts',
    },
  ];

  return (
    <div className="space-y-8">
      {/* 1. Clean Structured Page Header */}
      <header className="border-b border-[#E2E8F0] pb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#64748B]">
              {isPatient ? 'Family access & shared notes' : 'Caregiver workspace'}
            </p>
            <h1 className="mt-1.5 font-display text-balance text-[clamp(1.6rem,4vw,2.15rem)] font-semibold leading-tight tracking-tight text-[#0F172A]">
              Caregiver hub
            </h1>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#334155]">
              {isPatient
                ? 'Coordinate care shifts, manage family invite codes, and keep shared notes and key phone numbers in one place.'
                : 'Link to a patient using their 8-character invite code, coordinate care shifts, and write shared notes safely.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activePatientId && (
              <button
                type="button"
                onClick={handleCopyHandoff}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1652A8] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#103F85] whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Update copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy family update
                  </>
                )}
              </button>
            )}
            {activePatientId && activeTab !== 'log' && (
              <button
                type="button"
                onClick={() => setActiveTab('log')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#1652A8] bg-[#EAF2FC] px-3.5 text-sm font-semibold text-[#1652A8] transition-colors hover:bg-[#1652A8] hover:text-white whitespace-nowrap cursor-pointer"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Chat journal
              </button>
            )}
            {activePatientId && (
              <button
                type="button"
                onClick={onOpenReportProblem}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0F172A] whitespace-nowrap cursor-pointer"
              >
                <Flag className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                Report a problem
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0F172A] whitespace-nowrap cursor-pointer"
            >
              <Bell className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
              Reminders
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home-nurse')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0F172A] whitespace-nowrap cursor-pointer"
            >
              <Stethoscope className="h-4 w-4 text-[#1652A8]" aria-hidden="true" />
              Request Home Nurse
            </button>
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#0F172A] whitespace-nowrap cursor-pointer"
            >
              Care Plan
            </button>
          </div>
        </div>
      </header>

      {/* If caregiver has not linked a patient yet, show invite redemption directly */}
      {!activePatientId ? (
        <div className="max-w-2xl">
          <RedeemInviteForm
            loading={inviteBusy}
            error={inviteError}
            success={inviteSuccess}
            onRedeem={onRedeemInvite}
          />
        </div>
      ) : (
        <>
          <SampleNotice summary={summary} onUploadClick={() => onNavigate('upload')} />

          {/* Compact 3-Stat Progress Strip */}
          <dl className="grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-4 sm:px-5">
              <dt className="text-xs font-medium text-[#64748B]">
                Daily plan
              </dt>
              <dd className="mt-1 font-mono text-xl font-medium text-[#0F172A] tabular-nums">
                {tasksDone} / {tasksTotal}
              </dd>
              <p className="mt-0.5 text-xs text-[#64748B]">Tasks checked today</p>
            </div>
            <div className="p-4 sm:px-5">
              <dt className="text-xs font-medium text-[#64748B]">
                Shift checklist
              </dt>
              <dd className="mt-1 font-mono text-xl font-medium text-[#0F172A] tabular-nums">
                {shiftDone} / {summary.shiftChecklist.length}
              </dd>
              <p className="mt-0.5 text-xs text-[#64748B]">Prep steps completed</p>
            </div>
            <div className="p-4 sm:px-5">
              <dt className="text-xs font-medium text-[#64748B]">
                Family chat journal
              </dt>
              <dd className="mt-1 font-mono text-xl font-medium text-[#1652A8] tabular-nums">
                {notes.length}
              </dd>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {unseenAlertCount > 0
                  ? `${unseenAlertCount} unseen ${unseenAlertCount === 1 ? 'alert' : 'alerts'}`
                  : 'Handovers & care notes'}
              </p>
            </div>
          </dl>

          {/* 2. Clean 3-Tab Workspace Navigation */}
          <div
            role="tablist"
            aria-label="Caregiver workspace sections"
            className="flex gap-1 overflow-x-auto border-b border-[#E2E8F0]"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[44px] shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#1652A8] text-[#0F172A]'
                      : 'border-transparent text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {formError && <ErrorState message={formError} compact />}

          {/* TAB 1: OVERVIEW & ALERTS */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
              <section
                aria-labelledby="in-app-alerts-heading"
                className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
                    <h2
                      id="in-app-alerts-heading"
                      className="font-display text-lg font-semibold text-[#0F172A]"
                    >
                      In-app alerts
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenReportProblem}
                    className="inline-flex min-h-[40px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-[#0F172A] bg-[#FFFFFF] px-3.5 text-sm font-semibold text-[#0F172A] hover:bg-[#0F172A] hover:text-white whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Flag className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                    Report a problem
                  </button>
                </div>
                <p className="mt-1.5 text-sm text-[#334155]">
                  Any reported problem reminds the household to contact the doctor, or call 108 in an emergency. GharCare does not judge how serious it is.
                </p>

                {alertsError && (
                  <div className="mt-4">
                    <ErrorState message={alertsError} compact />
                  </div>
                )}

                {alerts.length === 0 ? (
                  <p className="mt-4 border-t border-[#EDF2F8] pt-4 text-sm text-[#64748B]">
                    No problems have been reported yet.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#EDF2F8] border-t border-[#EDF2F8]">
                    {alerts.map((alert) => (
                      <li
                        key={alert.id}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <p lang="en" className="text-base font-bold text-[#0F172A] break-words">
                            {alert.reportedItem}
                          </p>
                          {alert.sourceLine && (
                            <p lang="en" className="text-xs text-[#64748B] break-words">
                              Source line: &ldquo;{alert.sourceLine}&rdquo;
                            </p>
                          )}
                          {alert.details && (
                            <p className="text-sm text-[#334155] break-words">{alert.details}</p>
                          )}
                          <p className="font-mono text-xs text-[#64748B]">
                            Reported by {alert.reportedByName} ·{' '}
                            {new Date(alert.createdAtMs).toLocaleString()}
                          </p>
                          <p className="pt-0.5 text-sm font-semibold text-[#0F172A]">
                            Please contact the doctor, or call 108 in an emergency.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href="tel:108"
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 text-sm font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap transition-colors"
                          >
                            <PhoneCall className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                            Call 108
                          </a>
                          {alert.acknowledged ? (
                            <span className="px-2 text-xs font-medium text-[#64748B] whitespace-nowrap">
                              Seen
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={acknowledgingId === alert.id}
                              onClick={() => void handleMarkSeen(alert.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                            >
                              {acknowledgingId === alert.id ? (
                                <Loader2 className="h-4 w-4 animate-spin text-[#1652A8]" strokeWidth={2} aria-hidden="true" />
                              ) : (
                                <Check className="h-4 w-4 text-[#1652A8]" strokeWidth={2} aria-hidden="true" />
                              )}
                              Mark as seen
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  Caregiver shift checklist
                </h2>
                <ul className="mt-3 divide-y divide-[#EDF2F8]">
                  {summary.shiftChecklist.map((item) => {
                    const done = Boolean(checkedShift[item.id]);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onToggleShift(item.id)}
                          aria-pressed={done}
                          className="flex min-h-[54px] w-full items-start gap-3 py-3 text-left cursor-pointer"
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors ${
                              done
                                ? 'border-[#1652A8] bg-[#1652A8] text-white'
                                : 'border-[#9CA3AF] bg-[#FFFFFF]'
                            }`}
                          >
                            {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </span>
                          <div>
                            <p
                              className={`text-sm font-bold leading-snug ${
                                done ? 'text-[#1652A8] line-through' : 'text-[#0F172A]'
                              }`}
                            >
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-xs text-[#64748B]">{item.detail}</p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          )}

          {/* TAB 2: FAMILY CARE CHAT JOURNAL & SHIFT HANDOVERS */}
          {activeTab === 'log' && (
            <FamilyCareJournal
              language={language}
              userProfile={userProfile}
              patientName={summary.patientName}
              notes={notes}
              journalError={notesError}
              tasksDone={tasksDone}
              tasksTotal={tasksTotal}
              shiftDone={shiftDone}
              shiftTotal={summary.shiftChecklist.length}
              onAddNote={onAddNote}
              onDeleteNote={onDeleteNote}
            />
          )}

          {/* TAB 3: ACCESS & CONTACTS */}
          {activeTab === 'access' && (
            <div className="space-y-6">
              {isPatient ? (
                <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-5 w-5 shrink-0 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
                        <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                          Invite a caregiver with a code
                        </h2>
                      </div>
                      <button
                        type="button"
                        disabled={inviteBusy}
                        onClick={onCreateInvite}
                        className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1652A8] disabled:opacity-60 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        {inviteBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        )}
                        {inviteBusy ? 'Creating...' : 'New Invite Code'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-sm text-[#334155]">
                      Each code works once and expires in 7 days. Share it only with a family member or helper you trust.
                    </p>

                    {inviteError && (
                      <div className="mt-4">
                        <ErrorState message={inviteError} compact />
                      </div>
                    )}
                    {inviteSuccess && (
                      <p role="status" className="mt-4 flex items-start gap-2 rounded-lg border border-[#BFDBFE] bg-[#EAF2FC] px-4 py-2.5 text-sm font-semibold text-[#1652A8]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span className="break-words">{inviteSuccess}</span>
                      </p>
                    )}

                    <ul className="mt-4 divide-y divide-[#EDF2F8] border-t border-[#EDF2F8]">
                      {invites.length === 0 ? (
                        <li className="py-4 text-sm text-[#64748B]">
                          No invite codes created yet. Click &ldquo;New Invite Code&rdquo; to invite a caregiver.
                        </li>
                      ) : (
                        invites.map((inv) => {
                          const expired = inv.status === 'active' && inv.expiresAtMs <= Date.now();
                          return (
                            <li
                              key={inv.code}
                              className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="font-mono text-lg font-semibold tracking-widest text-[#0F172A] tabular-nums">
                                  {inv.code}
                                </p>
                                <p className="mt-0.5 text-xs text-[#64748B]">
                                  {inv.status === 'used'
                                    ? `Used by ${inv.usedByName || 'a caregiver'}`
                                    : inv.status === 'revoked'
                                    ? 'Cancelled'
                                    : expired
                                    ? 'Expired'
                                    : `Active · Expires ${new Date(inv.expiresAtMs).toLocaleDateString()}`}
                                </p>
                              </div>

                              {inv.status === 'active' && !expired && (
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCode(inv.code)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                                  >
                                    {copiedCode === inv.code ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-[#1652A8]" aria-hidden="true" />
                                        Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 text-[#1652A8]" aria-hidden="true" />
                                        Copy
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={inviteBusy}
                                    onClick={() => onRevokeInvite(inv.code)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-[#1652A8]" aria-hidden="true" />
                      <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                        Linked caregivers
                      </h2>
                    </div>
                    <p className="mt-1.5 text-sm text-[#334155]">
                      Removing a caregiver revokes their access immediately.
                    </p>

                    <ul className="mt-4 divide-y divide-[#EDF2F8] border-t border-[#EDF2F8]">
                      {linkedCaregivers.length === 0 ? (
                        <li className="py-4 text-sm text-[#64748B]">
                          No caregivers are linked yet.
                        </li>
                      ) : (
                        linkedCaregivers.map((cg) => (
                          <li
                            key={cg.caregiverId}
                            className="flex items-center justify-between gap-3 py-3.5"
                          >
                            <div>
                              <p className="font-bold text-[#0F172A]">{cg.caregiverName}</p>
                              <p className="font-mono text-xs text-[#64748B]">
                                Active · Code {cg.inviteCode}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={inviteBusy}
                              onClick={() => onRevokeCaregiver(cg.caregiverId)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#FECACA] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </section>
              ) : (
                <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
                  <div>
                    <RedeemInviteForm
                      loading={inviteBusy}
                      error={inviteError}
                      success={inviteSuccess}
                      onRedeem={onRedeemInvite}
                    />
                  </div>
                  {linkedPatients.length > 0 && (
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
                      <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                        Your linked patients
                      </h2>
                      <ul className="mt-4 divide-y divide-[#EDF2F8]">
                        {linkedPatients.map((link) => {
                          const selected = link.patientId === activePatientId;
                          return (
                            <li
                              key={link.patientId}
                              className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="font-bold text-[#0F172A]">{link.patientName}</p>
                                <p className="text-xs text-[#64748B]">
                                  {selected ? 'Currently viewing' : 'Linked patient'}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {!selected && (
                                  <button
                                    type="button"
                                    onClick={() => onSelectPatient(link.patientId)}
                                    className="min-h-[38px] rounded-lg bg-[#1652A8] px-3.5 text-xs font-semibold text-white hover:bg-[#103F85] cursor-pointer"
                                  >
                                    Switch to patient
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={inviteBusy}
                                  onClick={() => onUnlinkSelf(link.patientId)}
                                  className="min-h-[38px] rounded-lg border border-[#FECACA] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                                >
                                  Unlink
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {/* Key Contacts */}
              <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                    Key contacts
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddContact((prev) => !prev)}
                    className="min-h-[40px] rounded-lg border border-[#CBD5E1] px-3.5 text-sm font-semibold text-[#0F172A] hover:border-[#0F172A] cursor-pointer"
                  >
                    {showAddContact ? 'Cancel' : 'Add contact'}
                  </button>
                </div>

                {showAddContact && (
                  <form
                    onSubmit={handleAddContactSubmit}
                    className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EDF2F8] pt-4 sm:grid-cols-4"
                  >
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Name (e.g. Dr. Mehta)"
                      className="min-h-[44px] rounded-lg border border-[#CBD5E1] px-3 text-sm"
                    />
                    <input
                      type="text"
                      maxLength={120}
                      value={contactRole}
                      onChange={(e) => setContactRole(e.target.value)}
                      placeholder="Role (e.g. Clinic)"
                      className="min-h-[44px] rounded-lg border border-[#CBD5E1] px-3 text-sm"
                    />
                    <input
                      type="tel"
                      required
                      maxLength={40}
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Phone number"
                      className="min-h-[44px] rounded-lg border border-[#CBD5E1] px-3 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={savingContact || !contactName.trim() || !contactPhone.trim()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white hover:bg-[#1652A8] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {savingContact ? (
                        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
                      ) : null}
                      {savingContact ? 'Saving...' : 'Save contact'}
                    </button>
                  </form>
                )}

                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {contacts.length === 0 ? (
                    <li className="py-2 text-sm text-[#64748B] sm:col-span-2">
                      No saved contacts yet. Add your clinic or family phone numbers above.
                    </li>
                  ) : (
                    contacts.map((contact) => {
                      const canDelete =
                        isPatient || !contact.createdBy || contact.createdBy === userProfile.uid;
                      return (
                        <li
                          key={contact.id}
                          className="flex items-start justify-between gap-3 rounded-lg border border-[#EDF2F8] bg-[#F5F7FB] p-4"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F172A] truncate">{contact.name}</p>
                            <p className="text-xs text-[#64748B]">{contact.role}</p>
                            <a
                              href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                              className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#1652A8] hover:underline tabular-nums"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              {contact.phone}
                            </a>
                            {contact.notes && (
                              <p className="mt-1 text-xs text-[#64748B]">{contact.notes}</p>
                            )}
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteContactClick(contact.id)}
                              aria-label={`Remove ${contact.name}`}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </li>
                      );
                    })
                  )}
                </ul>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
