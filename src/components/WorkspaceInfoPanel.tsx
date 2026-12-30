import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileUp,
  Flag,
  Package,
  Phone,
  PhoneCall,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import type {
  CareAlert,
  DischargeSummary,
  EmergencyContact,
  PageId,
} from '../types/gharcare';
import type { WorkspaceAudience } from './ui/DesignSystem';

interface WorkspaceInfoPanelProps {
  workspaceView: WorkspaceAudience;
  summary: DischargeSummary;
  hasConfirmedSummary: boolean;
  completedTaskCount: number;
  totalTaskCount: number;
  lowSupplyCount: number;
  alerts: CareAlert[];
  contacts: EmergencyContact[];
  linkedCaregiverCount: number;
  canReportProblem: boolean;
  onNavigate: (page: PageId) => void;
  onOpenReportProblem?: () => void;
  onClose?: () => void;
}

export function WorkspaceInfoPanel({
  workspaceView,
  summary,
  hasConfirmedSummary,
  completedTaskCount,
  totalTaskCount,
  lowSupplyCount,
  alerts,
  contacts,
  linkedCaregiverCount,
  canReportProblem,
  onNavigate,
  onOpenReportProblem,
  onClose,
}: WorkspaceInfoPanelProps) {
  const isClinical = workspaceView === 'hospital-staff';
  const unseenAlerts = alerts.filter((a) => !a.acknowledged);
  const nextFollowUp = summary.followUps[0] ?? null;
  const primaryContact =
    contacts.find((c) => /doctor|clinic|hospital|pcp/i.test(`${c.name} ${c.role}`)) ??
    contacts[0] ??
    null;
  const progressPct =
    totalTaskCount > 0 ? Math.min(100, Math.round((completedTaskCount / totalTaskCount) * 100)) : 0;

  return (
    <aside
      aria-label={isClinical ? 'Clinical case context panel' : 'Care summary panel'}
      className="no-print w-full xl:w-[300px] xl:shrink-0 space-y-4"
    >
      {/* Top Context Card */}
      <div className="overflow-hidden rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,37,55,0.03)]">
        <div
          className={`flex items-start justify-between gap-2 border-b px-4 py-3.5 ${
            isClinical
              ? 'border-[#1E384C] bg-[#0F2537] text-[#F2F8F9]'
              : 'border-[#DCEAE6] bg-[#F4FAF8] text-[#0F2537]'
          }`}
        >
          <div className="min-w-0">
            <p
              className={`text-[11px] font-semibold ${
                isClinical ? 'text-[#5EEAD4]' : 'text-[#0D6E6E]'
              }`}
            >
              {isClinical ? 'Discharge Case Record' : 'Active Care Plan'}
            </p>
            <h2 className="mt-0.5 font-display text-sm font-semibold truncate">
              {summary.patientName}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Hide information panel"
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isClinical
                  ? 'text-[#8BA3B5] hover:bg-[#19354C] hover:text-white'
                  : 'text-[#5B7083] hover:bg-[#EBF5F2] hover:text-[#0F2537]'
              }`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-4">
          {/* Case metadata */}
          <dl className="space-y-2 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#5B7083] shrink-0">Facility</dt>
              <dd className="text-right font-medium text-[#0F2537] break-words">
                {summary.hospitalName}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#5B7083] shrink-0">Discharged</dt>
              <dd className="text-right font-mono font-medium text-[#0F2537] tabular-nums">
                {summary.dischargeDate}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#5B7083] shrink-0">Source status</dt>
              <dd className="text-right font-semibold text-[#0D6E6E]">
                {hasConfirmedSummary && !summary.isSample ? 'Confirmed' : 'Sample preview'}
              </dd>
            </div>
          </dl>

          {/* Daily Adherence Bar */}
          <div className="border-t border-[#EBF5F2] pt-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#344B5E]">
                {isClinical ? 'Day-1 adherence' : 'Today’s progress'}
              </span>
              <span className="font-mono font-semibold text-[#0D6E6E] tabular-nums">
                {completedTaskCount}/{totalTaskCount} ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EBF5F2]">
              <div
                className="h-full rounded-full bg-[#0D6E6E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Structured Status Rows */}
          <div className="divide-y divide-[#EBF5F2] border-t border-[#EBF5F2] text-xs">
            <button
              type="button"
              onClick={() => onNavigate('care-plan')}
              className="flex w-full items-center justify-between py-2.5 text-left hover:text-[#0D6E6E] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-[#344B5E]">
                <ClipboardCheck className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                Active medicines
              </span>
              <span className="font-mono font-semibold text-[#0F2537] tabular-nums">
                {summary.medications.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="flex w-full items-center justify-between py-2.5 text-left hover:text-[#0D6E6E] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-[#344B5E]">
                <Package
                  className={`h-3.5 w-3.5 ${lowSupplyCount > 0 ? 'text-[#B45309]' : 'text-[#0D6E6E]'}`}
                  aria-hidden="true"
                />
                Low-supply refills
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  lowSupplyCount > 0 ? 'text-[#B45309]' : 'text-[#0F766E]'
                }`}
              >
                {lowSupplyCount > 0 ? `${lowSupplyCount} low` : 'Stocked'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('caregiver')}
              className="flex w-full items-center justify-between py-2.5 text-left hover:text-[#0D6E6E] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-[#344B5E]">
                {unseenAlerts.length > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#D14338]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                )}
                {isClinical ? 'Open escalations' : 'Care alerts'}
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  unseenAlerts.length > 0 ? 'text-[#D14338]' : 'text-[#5B7083]'
                }`}
              >
                {unseenAlerts.length}
              </span>
            </button>

            {isClinical && (
              <button
                type="button"
                onClick={() => onNavigate('caregiver')}
                className="flex w-full items-center justify-between py-2.5 text-left hover:text-[#0D6E6E] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-[#344B5E]">
                  <Users className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
                  Linked caregivers
                </span>
                <span className="font-mono font-semibold text-[#0F2537] tabular-nums">
                  {linkedCaregiverCount}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#B7E1DC] bg-[#E6F5F3] px-3.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#D5EEEA] transition-colors cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {isClinical ? 'Update discharge summary' : 'Upload new summary'}
          </button>
        </div>
      </div>

      {/* Upcoming Follow-Up Card */}
      {nextFollowUp && (
        <div className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-4 space-y-2.5 shadow-[0_1px_2px_rgba(15,37,55,0.03)]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D6E6E]">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Next follow-up</span>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#0F2537] break-words">
              {nextFollowUp.provider}
            </p>
            <p className="font-mono text-xs font-medium text-[#0D6E6E]">
              {nextFollowUp.when}
            </p>
            <p className="text-xs text-[#5B7083] break-words">
              {nextFollowUp.location}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reminders')}
            className="text-xs font-semibold text-[#0D6E6E] hover:underline cursor-pointer"
          >
            Manage reminder schedule
          </button>
        </div>
      )}

      {/* Quick Clinical / Urgent Contact Card */}
      <div className="rounded-2xl border border-[#DCEAE6] bg-[#FFFFFF] p-4 space-y-3 shadow-[0_1px_2px_rgba(15,37,55,0.03)]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#344B5E]">
          {isClinical ? (
            <Building2 className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
          ) : (
            <Stethoscope className="h-3.5 w-3.5 text-[#0D6E6E]" aria-hidden="true" />
          )}
          <span>{isClinical ? 'Primary Care Contact' : 'Doctor & Emergency'}</span>
        </div>

        {primaryContact && (
          <div className="space-y-1 border-b border-[#EBF5F2] pb-3">
            <p className="text-sm font-semibold text-[#0F2537] truncate">
              {primaryContact.name}
            </p>
            <p className="text-xs text-[#5B7083] truncate">{primaryContact.role}</p>
            <a
              href={`tel:${primaryContact.phone.replace(/[^\d+]/g, '')}`}
              className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#0D6E6E] hover:underline tabular-nums"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {primaryContact.phone}
            </a>
          </div>
        )}

        <div className="space-y-2">
          <a
            href="tel:108"
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#D14338] px-3.5 text-xs font-semibold text-white hover:bg-[#B8352B] transition-colors"
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Emergency · Call 108
          </a>
          {canReportProblem && onOpenReportProblem && (
            <button
              type="button"
              onClick={onOpenReportProblem}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#F9C9C4] bg-[#FFF2F0] px-3.5 text-xs font-semibold text-[#9E241C] hover:bg-[#FFE4E0] transition-colors cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Report a problem
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
