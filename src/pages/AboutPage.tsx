import {
  ArrowRight,
  FileText,
  Lock,
  Printer,
  ShieldCheck,
  Type,
  Volume2,
} from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  type PageId,
  type TextScale,
} from '../types/gharcare';

interface AboutPageProps {
  textScale: TextScale;
  onChangeTextScale: (scale: TextScale) => void;
  onNavigate: (page: PageId) => void;
}

export function AboutPage({
  textScale,
  onChangeTextScale,
  onNavigate,
}: AboutPageProps) {
  return (
    <div className="space-y-8">
      {/* Clean Page Header */}
      <header className="border-b border-[#E2E8F0] pb-6">
        <h1 className="font-display text-balance text-[clamp(1.65rem,4vw,2.2rem)] font-semibold leading-tight tracking-tight text-[#0F172A]">
          About GharCare
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-[#334155]">
          &ldquo;Ghar&rdquo; means <strong className="font-semibold text-[#0F172A]">home</strong>. GharCare helps patients and families turn hospital discharge papers into clear, organized daily routines.
        </p>
      </header>

      {/* Two-Column Laptop Layout: Safety Boundaries + Privacy/Sample Notes */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
        <section className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1652A8]" strokeWidth={2} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                What GharCare does — and does not do
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-[#1652A8]">
                {MANDATORY_DISCLAIMER}
              </p>
              <div className="mt-5 grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-5 sm:grid-cols-2 text-sm leading-relaxed text-[#334155]">
                <div>
                  <h3 className="text-xs font-semibold text-[#1652A8]">
                    What it helps with
                  </h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5">
                    <li>Translating medical abbreviations like PO, BID, PRN, and f/u into everyday words</li>
                    <li>Organizing daily checklists for medicines, fluids, and gentle recovery habits</li>
                    <li>Practicing night-time care steps with the 2 AM Drill and reviewing confirmed diet guidance in the Food Guide</li>
                    <li>Keeping family caregivers coordinated with shared logs and contacts</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#B91C1C]">
                    What it never does
                  </h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5">
                    <li>Does not diagnose any new illness or symptom</li>
                    <li>Does not start, stop, or adjust medication doses</li>
                    <li>Does not replace a doctor, nurse, pharmacist, or emergency care</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Private access &amp; invite codes
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              Accounts use Google sign-in and Firebase Firestore security rules. Patients see only their own records and can invite family caregivers with a single-use 8-character code that can be cancelled anytime. Uploaded PDFs and images (max 5 MB) are sent to the server for extraction and are not permanently stored there.
            </p>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-[#EDF2F8] p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                About the sample discharge summary
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#334155]">
              To let anyone explore safely before pasting real papers, GharCare includes a{' '}
              <strong className="font-semibold text-[#0F172A]">made-up sample discharge summary</strong> for the fictional patient <strong className="font-semibold text-[#0F172A]">Mr. Ramesh Patel (age 68)</strong> at the fictional Riverview General Hospital. All phone numbers, names, and dates are purely illustrative examples.
            </p>
          </section>
        </div>
      </div>

      {/* Accessibility & Reading Preferences (Structured List — No Identical Card Row) */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-[#0F172A]">
          Accessibility &amp; reading preferences
        </h2>

        <dl className="divide-y divide-[#E2E8F0] text-sm text-[#334155]">
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6 first:pt-0">
            <dt className="flex w-full sm:w-52 shrink-0 items-center gap-2 font-semibold text-[#0F172A]">
              <Type className="h-4 w-4 shrink-0 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              Clear reading font
            </dt>
            <dd className="leading-relaxed">
              Uses large, open sans-serif typography paired with Telugu and Devanagari scripts for effortless reading.
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6">
            <dt className="flex w-full sm:w-52 shrink-0 items-center gap-2 font-semibold text-[#0F172A]">
              <Volume2 className="h-4 w-4 shrink-0 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              Read aloud
            </dt>
            <dd className="leading-relaxed">
              Tap Read aloud on the Care Plan page to hear the plain-language overview and medicines in English, Telugu, or Hindi.
            </dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:gap-6 last:pb-0">
            <dt className="flex w-full sm:w-52 shrink-0 items-center gap-2 font-semibold text-[#0F172A]">
              <Printer className="h-4 w-4 shrink-0 text-[#1652A8]" strokeWidth={1.9} aria-hidden="true" />
              Print-ready fridge sheet
            </dt>
            <dd className="leading-relaxed">
              Print the complete Care Plan cleanly without buttons or navigation clutter so everyone in the house can see it.
            </dd>
          </div>
        </dl>

        <div className="border-t border-[#E2E8F0] pt-5">
          <p className="mb-2.5 text-xs font-medium text-[#64748B]">
            Choose your preferred text size
          </p>
          <div
            role="group"
            aria-label="Choose text size"
            className="flex w-full flex-col gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] p-1 sm:inline-flex sm:w-auto sm:flex-row"
          >
            {(
              [
                { id: 'standard', label: 'Standard (16.5px)' },
                { id: 'large', label: 'Large (18px)' },
                { id: 'xlarge', label: 'Extra Large (19.5px)' },
              ] as Array<{ id: TextScale; label: string }>
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onChangeTextScale(option.id)}
                aria-pressed={textScale === option.id}
                className={`min-h-[42px] w-full sm:w-auto rounded-lg px-4 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  textScale === option.id
                    ? 'bg-[#1652A8] text-white'
                    : 'text-[#334155] hover:text-[#0F172A]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy, Compliance & Data Rights */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Privacy, multi-region compliance &amp; data rights
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#334155]">
            GharCare supports India&apos;s DPDP Act, EU GDPR, and US COPPA/CCPA safeguards including age-gate verification, parental consent for minors, consent-first cookie blocking, JSON data export, and permanent account erasure.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('privacy-controls')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1652A8] px-4 text-sm font-semibold text-white hover:bg-[#103F85] transition-colors cursor-pointer"
          >
            Privacy &amp; Data Controls
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="inline-flex min-h-[42px] items-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="inline-flex min-h-[42px] items-center rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
          >
            Terms of Service
          </button>
          <button
            type="button"
            onClick={() => onNavigate('grievance')}
            className="inline-flex min-h-[42px] items-center rounded-lg border border-[#BFDBFE] bg-[#EAF2FC] px-4 text-sm font-semibold text-[#1652A8] hover:bg-[#EAF2FC] transition-colors cursor-pointer"
          >
            Grievance Officer / Data Protection Contact
          </button>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => onNavigate('care-plan')}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#1652A8] px-5 text-sm font-semibold text-white hover:bg-[#103F85] transition-colors cursor-pointer"
        >
          Open Care Plan
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
        >
          Upload a Summary
        </button>
      </div>
    </div>
  );
}
