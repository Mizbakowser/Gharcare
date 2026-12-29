import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Loader2,
  Lock,
  MapPin,
  PhoneCall,
  Stethoscope,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  buildSharedCarePlanSnapshot,
  DEMO_NURSE_PROFILES,
  getCareTypeLabel,
  HOME_NURSE_CARE_TYPES,
  HOME_NURSE_DISCLAIMER,
  HOME_NURSE_LANGUAGES,
} from '../data/demoNurses';
import type {
  DischargeSummary,
  HomeNurseCareType,
  HomeNurseLanguage,
  HomeNurseRequestRecord,
  HomeNurseRequestStatus,
  PageId,
} from '../types/gharcare';

interface HomeNursePageProps {
  summary: DischargeSummary;
  requests: HomeNurseRequestRecord[];
  onCreateRequest: (payload: {
    nurseId: string;
    nurseName: string;
    careType: HomeNurseCareType;
    visitDate: string;
    visitTime: string;
    area: string;
    preferredLanguage: HomeNurseLanguage;
    notes: string;
    shareCarePlanConsent: boolean;
    sharedCarePlanSummary: string;
  }) => Promise<void>;
  onUpdateStatus: (
    requestId: string,
    status: HomeNurseRequestStatus
  ) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

type ViewMode = 'family' | 'demo-nurse';

function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeDisplay(rawTime: string): string {
  if (!rawTime || !/^\d{2}:\d{2}$/.test(rawTime)) return rawTime;
  const [hStr, mStr] = rawTime.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return rawTime;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

function statusStyle(status: HomeNurseRequestStatus): string {
  switch (status) {
    case 'Requested':
      return 'border-[#F3D8A8] bg-[#FEF7E8] text-[#92400E]';
    case 'Accepted':
      return 'border-[#BFDBFE] bg-[#EAF2FC] text-[#1652A8]';
    case 'Completed':
      return 'border-[#BFE3D0] bg-[#ECFDF5] text-[#1652A8]';
    case 'Cancelled':
      return 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]';
  }
}

export function HomeNursePage({
  summary,
  requests,
  onCreateRequest,
  onUpdateStatus,
  onNavigate: _onNavigate,
}: HomeNursePageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('family');
  const [careType, setCareType] = useState<HomeNurseCareType>('wound-dressing');
  const [visitDate, setVisitDate] = useState<string>(todayIsoDate);
  const [visitTime, setVisitTime] = useState<string>('09:00');
  const [area, setArea] = useState<string>('');
  const [preferredLanguage, setPreferredLanguage] =
    useState<HomeNurseLanguage>('English');
  const [notes, setNotes] = useState<string>('');
  const [selectedNurseId, setSelectedNurseId] = useState<string>(
    DEMO_NURSE_PROFILES[0].id
  );
  // Explicit opt-in consent checkbox starts unchecked
  const [shareCarePlanConsent, setShareCarePlanConsent] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [nurseFilterId, setNurseFilterId] = useState<string>('all');

  const selectedNurse = useMemo(
    () =>
      DEMO_NURSE_PROFILES.find((n) => n.id === selectedNurseId) ??
      DEMO_NURSE_PROFILES[0],
    [selectedNurseId]
  );

  const carePlanPreview = useMemo(
    () => buildSharedCarePlanSnapshot(summary),
    [summary]
  );

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === 'Requested').length,
    [requests]
  );

  const filteredNurseRequests = useMemo(() => {
    if (nurseFilterId === 'all') return requests;
    return requests.filter((r) => r.nurseId === nurseFilterId);
  }, [requests, nurseFilterId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!visitDate || !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
      setFormError('Please select a visit date.');
      return;
    }
    if (!visitTime.trim()) {
      setFormError('Please choose a preferred visit time.');
      return;
    }
    if (!area.trim()) {
      setFormError('Please enter your area or locality.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateRequest({
        nurseId: selectedNurse.id,
        nurseName: selectedNurse.name,
        careType,
        visitDate,
        visitTime: formatTimeDisplay(visitTime),
        area: area.trim(),
        preferredLanguage,
        notes: notes.trim(),
        shareCarePlanConsent,
        sharedCarePlanSummary: shareCarePlanConsent ? carePlanPreview : '',
      });
      setNotes('');
      setShareCarePlanConsent(false);
      setFormSuccess(
        `Request sent to ${selectedNurse.name} (Demo profile). Status is now Requested. You can switch to Demo Nurse View to accept it.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not send the request right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (
    requestId: string,
    nextStatus: HomeNurseRequestStatus
  ) => {
    setStatusError(null);
    setUpdatingId(requestId);
    try {
      await onUpdateStatus(requestId, nextStatus);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Could not update request status right now. Please try again.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Mandatory Demo & Emergency Disclaimer */}
      <div
        role="alert"
        className="flex flex-col gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[#7F1D1D]">
              {HOME_NURSE_DISCLAIMER}
            </p>
            <p className="mt-0.5 text-xs text-[#B91C1C]">
              Sample nurse profiles are for demonstration only. No payments or bookings are processed.
            </p>
          </div>
        </div>
        <a
          href="tel:108"
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          Call 108
        </a>
      </div>

      {/* Page Header */}
      <header className="border-b border-[#E2E8F0] pb-6 space-y-5">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#64748B]">
            Home Support · {summary.patientName}
          </p>
          <h1 className="mt-1 font-display text-balance text-[clamp(1.55rem,4vw,2.1rem)] font-semibold leading-tight tracking-tight text-[#0F172A]">
            Request Home Nurse
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
            Choose the care needed, visit time, area, and preferred language, then pick one of the sample nurse profiles below. No payments required.
          </p>
        </div>

        {/* Clean 2-Tab Switcher: Family View vs Demo Nurse View */}
        <div
          role="tablist"
          aria-label="Home nurse workspace mode"
          className="flex gap-1 border-t border-[#E2E8F0] pt-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'family'}
            onClick={() => setViewMode('family')}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer ${
              viewMode === 'family'
                ? 'bg-[#0F172A] text-white'
                : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#334155] hover:text-[#0F172A]'
            }`}
          >
            <Stethoscope className="h-4 w-4" aria-hidden="true" />
            Family Request
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'demo-nurse'}
            onClick={() => setViewMode('demo-nurse')}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer ${
              viewMode === 'demo-nurse'
                ? 'bg-[#1652A8] text-white'
                : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#334155] hover:text-[#0F172A]'
            }`}
          >
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            Demo Nurse View
            {pendingCount > 0 && (
              <span
                className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                  viewMode === 'demo-nurse'
                    ? 'bg-[#FFFFFF]/20 text-white'
                    : 'bg-[#FEF7E8] text-[#92400E]'
                }`}
              >
                {pendingCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {statusError && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
        >
          {statusError}
        </div>
      )}

      {viewMode === 'family' ? (
        <div className="space-y-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Care Type, Date, Time, Area & Language */}
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  1. Visit details
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Select the care needed, date, time, area, and language for the home visit.
                </p>
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold uppercase tracking-wide text-[#334155]">
                  Care type
                </legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {HOME_NURSE_CARE_TYPES.map((option) => {
                    const selected = careType === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setCareType(option.id)}
                        aria-pressed={selected}
                        className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#1652A8] bg-[#EAF2FC]'
                            : 'border-[#E2E8F0] bg-[#FAFBFA] hover:border-[#94A3B8]'
                        }`}
                      >
                        <span className="flex w-full items-center justify-between gap-2 text-sm font-semibold text-[#0F172A]">
                          <span>{option.label}</span>
                          {selected && (
                            <Check className="h-4 w-4 text-[#1652A8] shrink-0" aria-hidden="true" />
                          )}
                        </span>
                        <span className="mt-1 text-xs leading-relaxed text-[#334155]">
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="nurse-visit-date"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155]"
                  >
                    Date
                  </label>
                  <input
                    id="nurse-visit-date"
                    type="date"
                    required
                    value={visitDate}
                    min={todayIsoDate()}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] focus:border-[#1652A8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="nurse-visit-time"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155]"
                  >
                    Time
                  </label>
                  <input
                    id="nurse-visit-time"
                    type="time"
                    required
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] focus:border-[#1652A8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="nurse-visit-area"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155]"
                  >
                    Area / locality
                  </label>
                  <input
                    id="nurse-visit-area"
                    type="text"
                    required
                    maxLength={160}
                    placeholder="e.g., Banjara Hills, Hyderabad"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1652A8] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="nurse-visit-language"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155]"
                  >
                    Preferred language
                  </label>
                  <select
                    id="nurse-visit-language"
                    value={preferredLanguage}
                    onChange={(e) =>
                      setPreferredLanguage(e.target.value as HomeNurseLanguage)
                    }
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] focus:border-[#1652A8] focus:outline-none"
                  >
                    {HOME_NURSE_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="nurse-visit-notes"
                  className="block text-xs font-semibold uppercase tracking-wide text-[#334155]"
                >
                  Optional visit instructions
                </label>
                <textarea
                  id="nurse-visit-notes"
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional: gate landmark, prescription ready at home, preferred contact person..."
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] p-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1652A8] focus:outline-none"
                />
              </div>
            </section>

            {/* Step 2: 4 Sample Nurse Profiles (Demo profile, no ratings/reviews) */}
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    2. Choose a nurse profile
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Select one of the 4 sample profiles below. All profiles are demo examples with skills, languages, and availability only.
                  </p>
                </div>
                <p className="text-xs font-medium text-[#64748B]">
                  4 sample profiles · No ratings or payments
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {DEMO_NURSE_PROFILES.map((nurse) => {
                  const isSelected = selectedNurseId === nurse.id;
                  const matchesCare = nurse.careTypes.includes(careType);
                  const matchesLang = nurse.languages.includes(preferredLanguage);

                  return (
                    <button
                      key={nurse.id}
                      type="button"
                      onClick={() => setSelectedNurseId(nurse.id)}
                      aria-pressed={isSelected}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#1652A8] bg-[#F5F7FB] ring-1 ring-[#1652A8]'
                          : 'border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold uppercase tracking-wide text-[#92400E] bg-[#FEF7E8] border border-[#F3D8A8] rounded px-2 py-0.5">
                                {nurse.demoLabel}
                              </span>
                              {matchesCare && matchesLang && (
                                <span className="text-xs font-medium text-[#1652A8]">
                                  Matches care &amp; language
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 font-display text-base font-semibold text-[#0F172A]">
                              {nurse.name}
                            </h3>
                            <p className="text-xs text-[#334155]">{nurse.roleTitle}</p>
                          </div>
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
                                ? 'border-[#1652A8] bg-[#1652A8] text-white'
                                : 'border-[#CBD5E1] bg-[#FFFFFF] text-transparent'
                            }`}
                            aria-hidden="true"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        </div>

                        <dl className="space-y-2 border-t border-[#E2E8F0] pt-3 text-xs">
                          <div>
                            <dt className="font-semibold text-[#334155]">Skills</dt>
                            <dd className="mt-0.5 text-[#0F172A]">
                              {nurse.skills.join(' · ')}
                            </dd>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <dt className="font-semibold text-[#334155]">Languages</dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {nurse.languages.join(', ')}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-semibold text-[#334155]">Availability</dt>
                              <dd className="mt-0.5 text-[#0F172A]">
                                {nurse.availability}
                              </dd>
                            </div>
                          </div>
                          <div>
                            <dt className="font-semibold text-[#334155]">Demo areas</dt>
                            <dd className="mt-0.5 text-[#334155]">{nurse.areasServed}</dd>
                          </div>
                        </dl>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Explicit Consent Gate for Care-Plan Details */}
            <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  3. Care-plan sharing consent
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Your discharge care plan stays private by default. Tick the box below only if you want to attach care-plan details to this demo request.
                </p>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-[#E2E8F0] bg-[#FAFBFA] p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareCarePlanConsent}
                  onChange={(e) => setShareCarePlanConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#CBD5E1] text-[#1652A8] focus:ring-[#1652A8]"
                />
                <span className="text-sm leading-relaxed text-[#0F172A]">
                  <span className="font-semibold">
                    I consent to share care-plan details with {selectedNurse.name} (Demo profile)
                  </span>
                  <span className="mt-1 block text-xs text-[#334155]">
                    Only if ticked, GharCare will include the patient overview, confirmed medicine list, and discharge warning signs with this request. Leave unticked to keep care-plan details hidden.
                  </span>
                </span>
              </label>

              {shareCarePlanConsent ? (
                <div className="rounded-lg border border-[#BFDBFE] bg-[#F5F7FB] p-3.5 space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1652A8]">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview of care-plan details that will be shared:
                  </p>
                  <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#334155]">
                    {carePlanPreview}
                  </pre>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-xs text-[#334155]">
                  <Lock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  Care-plan details will NOT be shared with this request.
                </p>
              )}

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-medium text-[#DC2626]"
                >
                  {formError}
                </p>
              )}

              {formSuccess && (
                <div
                  role="status"
                  className="flex flex-col gap-2.5 rounded-lg border border-[#BFE3D0] bg-[#ECFDF5] px-4 py-3 text-sm text-[#1652A8] sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-medium">{formSuccess}</span>
                  <button
                    type="button"
                    onClick={() => setViewMode('demo-nurse')}
                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg bg-[#1652A8] px-3 text-xs font-semibold text-white hover:bg-[#0A5442] cursor-pointer"
                  >
                    Open Demo Nurse View
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#64748B]">
                  Selected: <strong className="text-[#0F172A]">{selectedNurse.name}</strong> (Demo profile) · No payments
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1652A8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#103F85] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Sending request...
                    </>
                  ) : (
                    'Send Home Nurse Request'
                  )}
                </button>
              </div>
            </section>
          </form>

          {/* Family Requests History */}
          <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Your home nurse requests ({requests.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Track request status: Requested, Accepted, Completed, or Cancelled.
                </p>
              </div>
              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setViewMode('demo-nurse')}
                  className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-[#1652A8] bg-[#EAF2FC] px-3 text-xs font-semibold text-[#1652A8] hover:bg-[#D8E7FA] cursor-pointer"
                >
                  Switch to Demo Nurse View ({pendingCount} pending)
                </button>
              )}
            </div>

            {requests.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFA] p-5 text-sm text-[#64748B]">
                No home nurse requests sent yet. Fill out the form above to send a demo request.
              </p>
            ) : (
              <ul className="space-y-3">
                {requests.map((req) => {
                  const busy = updatingId === req.id;
                  return (
                    <li
                      key={req.id}
                      className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFA] p-4 space-y-3"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-[#0F172A]">
                              {getCareTypeLabel(req.careType)}
                            </h3>
                            <span
                              className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${statusStyle(
                                req.status
                              )}`}
                            >
                              {req.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#334155]">
                            Nurse: <strong className="text-[#0F172A]">{req.nurseName}</strong> (Demo profile) · Requested by {req.createdByName}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {req.status === 'Requested' && (
                            <button
                              type="button"
                              onClick={() => setViewMode('demo-nurse')}
                              className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EAF2FC] px-3 text-xs font-semibold text-[#1652A8] hover:bg-[#D8E7FA] cursor-pointer"
                            >
                              Accept in Demo Nurse View
                            </button>
                          )}
                          {req.status === 'Accepted' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(req.id, 'Completed')}
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-[#1652A8] px-3 text-xs font-semibold text-white hover:bg-[#0A5442] disabled:opacity-60 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Mark Completed
                            </button>
                          )}
                          {(req.status === 'Requested' || req.status === 'Accepted') && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(req.id, 'Cancelled')}
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#DC2626] hover:border-[#DC2626] disabled:opacity-60 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-2 text-xs text-[#334155] sm:grid-cols-2 lg:grid-cols-4">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          {req.visitDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          {req.visitTime}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          {req.area}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          {req.preferredLanguage}
                        </span>
                      </div>

                      {req.notes && (
                        <p className="text-xs text-[#334155]">
                          <strong className="text-[#0F172A]">Note:</strong> {req.notes}
                        </p>
                      )}

                      <p className="text-xs font-medium text-[#334155]">
                        {req.shareCarePlanConsent ? (
                          <span className="text-[#1652A8]">
                            Care-plan details shared with explicit consent.
                          </span>
                        ) : (
                          <span>
                            Care-plan details not shared (consent not ticked).
                          </span>
                        )}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      ) : (
        /* Simple Demo Nurse View */
        <section className="rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-block rounded border border-[#F3D8A8] bg-[#FEF7E8] px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-[#92400E]">
                Demo Nurse View · Demo only
              </span>
              <h2 className="mt-2 font-display text-lg font-semibold text-[#0F172A]">
                Incoming home visit requests
              </h2>
              <p className="mt-0.5 text-xs text-[#334155]">
                Review requests sent by the family, accept pending visits, or mark accepted visits as completed. Care-plan details appear only when the family ticked consent.
              </p>
            </div>

            <div className="sm:w-64">
              <label
                htmlFor="demo-nurse-filter"
                className="block text-xs font-semibold uppercase tracking-wide text-[#334155]"
              >
                Viewing as demo nurse
              </label>
              <select
                id="demo-nurse-filter"
                value={nurseFilterId}
                onChange={(e) => setNurseFilterId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-sm text-[#0F172A] focus:border-[#1652A8] focus:outline-none"
              >
                <option value="all">All 4 demo nurses ({requests.length})</option>
                {DEMO_NURSE_PROFILES.map((nurse) => (
                  <option key={nurse.id} value={nurse.id}>
                    {nurse.name} (Demo profile)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredNurseRequests.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#FAFBFA] p-6 text-center space-y-3">
              <p className="text-sm text-[#334155]">
                No incoming requests found for this demo nurse yet.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('family')}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1652A8] cursor-pointer"
              >
                Go to Family Request form
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {filteredNurseRequests.map((req) => {
                const busy = updatingId === req.id;
                return (
                  <li
                    key={req.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFA] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-semibold text-[#0F172A]">
                            {getCareTypeLabel(req.careType)}
                          </h3>
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${statusStyle(
                              req.status
                            )}`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#334155]">
                          Assigned to <strong className="text-[#0F172A]">{req.nurseName}</strong> (Demo profile) · Requested by {req.createdByName}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {req.status === 'Requested' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(req.id, 'Accepted')}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#1652A8] px-4 text-xs font-semibold text-white hover:bg-[#103F85] disabled:opacity-60 cursor-pointer"
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Accept Request
                          </button>
                        )}
                        {req.status === 'Accepted' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(req.id, 'Completed')}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#1652A8] px-4 text-xs font-semibold text-white hover:bg-[#0A5442] disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Mark Completed
                          </button>
                        )}
                        {(req.status === 'Requested' || req.status === 'Accepted') && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatusChange(req.id, 'Cancelled')}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#DC2626] hover:border-[#DC2626] disabled:opacity-60 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-3 text-xs text-[#334155] sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <span className="block font-semibold text-[#64748B]">Date</span>
                        <span className="mt-0.5 block font-medium text-[#0F172A]">
                          {req.visitDate}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-[#64748B]">Time</span>
                        <span className="mt-0.5 block font-medium text-[#0F172A]">
                          {req.visitTime}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-[#64748B]">Area</span>
                        <span className="mt-0.5 block font-medium text-[#0F172A]">
                          {req.area}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-[#64748B]">Language</span>
                        <span className="mt-0.5 block font-medium text-[#0F172A]">
                          {req.preferredLanguage}
                        </span>
                      </div>
                    </div>

                    {req.notes && (
                      <p className="text-xs text-[#334155]">
                        <strong className="text-[#0F172A]">Family note:</strong> {req.notes}
                      </p>
                    )}

                    {/* Consent-Gated Care Plan Details */}
                    {req.shareCarePlanConsent && req.sharedCarePlanSummary ? (
                      <div className="rounded-lg border border-[#BFE3D0] bg-[#ECFDF5] p-3.5 space-y-1.5">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1652A8]">
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          Shared Care-Plan Details (Family consented)
                        </p>
                        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#1E293B]">
                          {req.sharedCarePlanSummary}
                        </pre>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 text-xs text-[#64748B]">
                        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Care-plan details not shared — the family did not tick consent to share their care plan.
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
