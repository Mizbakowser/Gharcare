import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, PhoneCall, X } from 'lucide-react';
import type { WarningSign } from '../types/gharcare';
import type { AppLanguage } from '../utils/i18n';

interface ReportProblemModalProps {
  open: boolean;
  onClose: () => void;
  warningSigns: WarningSign[];
  language?: AppLanguage;
  onSubmitReport: (entry: {
    reportedItem: string;
    sourceLine: string;
    details: string;
  }) => Promise<void>;
}

const MODAL_COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    somethingElse: string;
    somethingElseDesc: string;
    detailsLabel: string;
    detailsPlaceholder: string;
    submitBtn: string;
    submittingBtn: string;
    cancelBtn: string;
    doneBtn: string;
    noWarningsNote: string;
    guidanceHeading: string;
    guidanceBody: string;
    alertSentNote: string;
    call108: string;
    sourceLineLabel: string;
    errorFallback: string;
  }
> = {
  en: {
    title: 'Report a problem',
    subtitle:
      'Choose a warning sign listed in your summary, or choose "Something else". GharCare does not judge how serious it is.',
    somethingElse: 'Something else',
    somethingElseDesc: 'Another symptom or concern not listed above',
    detailsLabel: 'Optional note for your caregiver',
    detailsPlaceholder: 'Add any short detail you want to share...',
    submitBtn: 'Send report & alert caregiver',
    submittingBtn: 'Sending report...',
    cancelBtn: 'Cancel',
    doneBtn: 'Close',
    noWarningsNote:
      'No warning signs were listed in this summary. You can still select "Something else" below.',
    guidanceHeading: 'Please contact the doctor, or call 108 in an emergency.',
    guidanceBody:
      'This app does not judge how serious a symptom is. Please contact your doctor directly, or call 108 right away in an emergency.',
    alertSentNote: 'An in-app alert has been created for your linked caregiver.',
    call108: 'Call 108',
    sourceLineLabel: 'Source line',
    errorFallback:
      'Could not save the alert right now. Please contact the doctor, or call 108 in an emergency.',
  },
  te: {
    title: 'సమస్యను తెలియజేయండి (Report a problem)',
    subtitle:
      'మీ సారాంశంలో రాసిన హెచ్చరికలలో ఒకదానిని ఎంచుకోండి, లేదా "మరొకటి (Something else)" ఎంచుకోండి. అది ఎంత తీవ్రమైనదో ఈ యాప్ నిర్ణయించదు.',
    somethingElse: 'మరొకటి (Something else)',
    somethingElseDesc: 'పైన లేని ఇతర లక్షణం లేదా సమస్య',
    detailsLabel: 'సంరక్షకుడి కోసం ఐచ్ఛిక గమనిక',
    detailsPlaceholder: 'మీరు చెప్పాలనుకున్న చిన్న వివరణ రాయండి...',
    submitBtn: 'నివేదిక పంపండి & సంరక్షకుడికి అలర్ట్ చేయండి',
    submittingBtn: 'పంపబడుతోంది...',
    cancelBtn: 'రద్దు చేయండి',
    doneBtn: 'మూసివేయండి',
    noWarningsNote:
      'ఈ సారాంశంలో హెచ్చరికలు ఏవీ లేవు. మీరు దిగువన "మరొకటి" ఎంచుకోవచ్చు.',
    guidanceHeading: 'దయచేసి డాక్టర్‌ను సంప్రదించండి, లేదా అత్యవసరమైతే 108 కు కాల్ చేయండి.',
    guidanceBody:
      'ఈ యాప్ సమస్య ఎంత తీవ్రమైనదో నిర్ణయించదు. దయచేసి నేరుగా డాక్టర్‌ను సంప్రదించండి, లేదా అత్యవసర పరిస్థితిలో వెంటనే 108 కు కాల్ చేయండి.',
    alertSentNote: 'మీ లింక్ అయిన సంరక్షకుడికి యాప్‌లో అలర్ట్ పంపబడింది.',
    call108: '108 కు కాల్ చేయండి',
    sourceLineLabel: 'మూల వాక్యం',
    errorFallback:
      'అలర్ట్ సేవ్ కాలేదు. దయచేసి డాక్టర్‌ను సంప్రదించండి, లేదా అత్యవసరమైతే 108 కు కాల్ చేయండి.',
  },
  hi: {
    title: 'समस्या की सूचना दें (Report a problem)',
    subtitle:
      'सारांश में लिखे संकेतों में से चुनें, या "कुछ और (Something else)" चुनें। यह ऐप यह तय नहीं करता कि समस्या कितनी गंभीर है।',
    somethingElse: 'कुछ और (Something else)',
    somethingElseDesc: 'कोई अन्य लक्षण या चिंता जो ऊपर नहीं लिखी है',
    detailsLabel: 'देखभालकर्ता के लिए वैकल्पिक नोट',
    detailsPlaceholder: 'कोई छोटी जानकारी जो आप बताना चाहते हैं...',
    submitBtn: 'रिपोर्ट भेजें और देखभालकर्ता को अलर्ट करें',
    submittingBtn: 'भेजा जा रहा है...',
    cancelBtn: 'रद्द करें',
    doneBtn: 'बंद करें',
    noWarningsNote:
      'इस सारांश में कोई चेतावनी संकेत नहीं लिखे हैं। आप नीचे "कुछ और" चुन सकते हैं।',
    guidanceHeading: 'कृपया डॉक्टर से संपर्क करें, या आपात स्थिति में 108 पर कॉल करें।',
    guidanceBody:
      'यह ऐप यह तय नहीं करता कि कोई समस्या कितनी गंभीर है। कृपया सीधे डॉक्टर से संपर्क करें, या आपात स्थिति में तुरंत 108 पर कॉल करें।',
    alertSentNote: 'आपके लिंक किए गए देखभालकर्ता के लिए ऐप में अलर्ट बना दिया गया है।',
    call108: '108 पर कॉल करें',
    sourceLineLabel: 'मूल पंक्ति',
    errorFallback:
      'अलर्ट सेव नहीं हो सका। कृपया डॉक्टर से संपर्क करें, या आपात स्थिति में 108 पर कॉल करें।',
  },
};

export function ReportProblemModal({
  open,
  onClose,
  warningSigns,
  language = 'en',
  onSubmitReport,
}: ReportProblemModalProps) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const copy = MODAL_COPY[language];

  useEffect(() => {
    if (!open) {
      setSelectedId('');
      setDetails('');
      setBusy(false);
      setError(null);
      setSubmitted(false);
    }
  }, [open]);

  if (!open) return null;

  const isSomethingElse = selectedId === '__something_else__';
  const chosenSign = warningSigns.find((w) => w.id === selectedId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmitReport({
        reportedItem: isSomethingElse
          ? 'Something else'
          : chosenSign?.symptom || 'Something else',
        sourceLine: isSomethingElse ? '' : chosenSign?.sourceLine || '',
        details: details.trim().slice(0, 500),
      });
      setSubmitted(true);
    } catch {
      setError(copy.errorFallback);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-[#142320]/60 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-problem-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-[#E2D9C8] bg-[#FFFDF9] p-5 shadow-2xl sm:rounded-xl sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[#EBE3D4] pb-4">
          <h2
            id="report-problem-title"
            className="font-display text-2xl font-bold text-[#142320]"
          >
            {copy.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.doneBtn}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#61756F] hover:bg-[#EBE3D4] hover:text-[#142320] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-5 space-y-5">
            <div
              role="status"
              className="rounded-xl border border-[#E2D9C8] bg-[#F7F3EC] p-5 space-y-3"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#145C52]"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <p className="font-display text-xl font-bold text-[#142320]">
                    {copy.guidanceHeading}
                  </p>
                  <p className="text-[0.98rem] leading-relaxed text-[#3D524C]">
                    {copy.guidanceBody}
                  </p>
                  <p className="text-sm font-semibold text-[#145C52]">
                    {copy.alertSentNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href="tel:108"
                className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#C83E37] px-5 text-base font-semibold text-white hover:bg-[#9E2F2A] transition-colors"
              >
                <PhoneCall className="h-5 w-5" aria-hidden="true" />
                {copy.call108}
              </a>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[50px] items-center justify-center rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-6 text-base font-semibold text-[#142320] hover:border-[#142320] transition-colors cursor-pointer"
              >
                {copy.doneBtn}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-5">
            <p className="text-[0.98rem] leading-relaxed text-[#3D524C]">
              {copy.subtitle}
            </p>

            {warningSigns.length === 0 && (
              <p className="rounded-lg border border-[#E2D9C8] bg-[#F7F3EC] px-4 py-3 text-sm text-[#3D524C]">
                {copy.noWarningsNote}
              </p>
            )}

            {/* Neutral list: ONLY warning signs written in summary + "Something else". Zero severity labels or color coding. */}
            <fieldset className="space-y-2.5">
              <legend className="sr-only">{copy.title}</legend>
              {warningSigns.map((sign) => {
                const selected = selectedId === sign.id;
                return (
                  <label
                    key={sign.id}
                    className={`flex min-h-[58px] cursor-pointer items-start gap-3.5 rounded-lg border-2 px-4 py-3.5 transition-colors ${
                      selected
                        ? 'border-[#145C52] bg-[#EBF0FC]'
                        : 'border-[#E2D9C8] bg-[#FFFDF9] hover:border-[#61756F]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="problem-item"
                      value={sign.id}
                      checked={selected}
                      onChange={() => setSelectedId(sign.id)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#145C52]"
                    />
                    <div className="min-w-0 flex-1">
                      <p lang="en" className="text-[0.98rem] font-bold leading-snug text-[#142320] break-words">
                        {sign.symptom}
                      </p>
                      {sign.sourceLine && (
                        <p lang="en" className="mt-1 text-xs text-[#61756F] break-words">
                          {copy.sourceLineLabel}: &ldquo;{sign.sourceLine}&rdquo;
                        </p>
                      )}
                    </div>
                  </label>
                );
              })}

              <label
                className={`flex min-h-[58px] cursor-pointer items-start gap-3.5 rounded-lg border-2 px-4 py-3.5 transition-colors ${
                  isSomethingElse
                    ? 'border-[#145C52] bg-[#EBF0FC]'
                    : 'border-[#E2D9C8] bg-[#FFFDF9] hover:border-[#61756F]'
                }`}
              >
                <input
                  type="radio"
                  name="problem-item"
                  value="__something_else__"
                  checked={isSomethingElse}
                  onChange={() => setSelectedId('__something_else__')}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#145C52]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[0.98rem] font-bold text-[#142320]">
                    {copy.somethingElse}
                  </p>
                  <p className="mt-0.5 text-sm text-[#61756F]">
                    {copy.somethingElseDesc}
                  </p>
                </div>
              </label>
            </fieldset>

            <div>
              <label
                htmlFor="report-problem-details"
                className="block text-sm font-semibold text-[#142320]"
              >
                {copy.detailsLabel}
              </label>
              <textarea
                id="report-problem-details"
                rows={2}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={copy.detailsPlaceholder}
                className="mt-1.5 w-full rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] p-3 text-[0.96rem] text-[#142320]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[#F0C4C0] bg-[#FDF0EE] px-4 py-3 text-sm font-semibold text-[#9E2F2A]"
              >
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-5 text-sm font-semibold text-[#142320] hover:border-[#142320] transition-colors cursor-pointer"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={!selectedId || busy}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#142320] px-6 text-sm font-semibold text-white hover:bg-[#145C52] disabled:bg-[#CFC4AE] disabled:text-[#61756F] disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} aria-hidden="true" />}
                {busy ? copy.submittingBtn : copy.submitBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
