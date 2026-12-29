import { useEffect, useState } from 'react';
import { Cookie, Lock, SlidersHorizontal, X } from 'lucide-react';
import type { PageId } from '../types/gharcare';
import type { CookieConsentPreferences } from '../utils/privacyConsent';

interface CookieConsentBannerProps {
  preferences: CookieConsentPreferences;
  forceOpen: boolean;
  isMinorLocked: boolean;
  onSave: (next: { analytics: boolean; personalization: boolean }) => void;
  onCloseForceOpen: () => void;
  onNavigate: (page: PageId) => void;
}

export function CookieConsentBanner({
  preferences,
  forceOpen,
  isMinorLocked,
  onSave,
  onCloseForceOpen,
  onNavigate,
}: CookieConsentBannerProps) {
  const [customizeOpen, setCustomizeOpen] = useState(forceOpen);
  const [analytics, setAnalytics] = useState(
    isMinorLocked ? false : preferences.analytics
  );
  const [personalization, setPersonalization] = useState(
    isMinorLocked ? false : preferences.personalization
  );

  useEffect(() => {
    if (forceOpen) {
      setCustomizeOpen(true);
      setAnalytics(isMinorLocked ? false : preferences.analytics);
      setPersonalization(isMinorLocked ? false : preferences.personalization);
    }
  }, [forceOpen, isMinorLocked, preferences.analytics, preferences.personalization]);

  const shouldRender = !preferences.decisionMade || forceOpen;
  if (!shouldRender) return null;

  const handleEssentialOnly = () => {
    onSave({ analytics: false, personalization: false });
    onCloseForceOpen();
  };

  const handleAcceptAll = () => {
    if (isMinorLocked) {
      onSave({ analytics: false, personalization: false });
    } else {
      onSave({ analytics: true, personalization: true });
    }
    onCloseForceOpen();
  };

  const handleSaveCustom = () => {
    onSave({
      analytics: isMinorLocked ? false : analytics,
      personalization: isMinorLocked ? false : personalization,
    });
    onCloseForceOpen();
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie and tracking consent"
      className="no-print fixed bottom-[64px] md:bottom-4 left-3 right-3 z-50 mx-auto max-w-4xl rounded-xl border border-[#CFC4AE] bg-[#FFFDF9] shadow-xl"
    >
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Cookie
              className="mt-0.5 h-5 w-5 shrink-0 text-[#145C52]"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-[#142320]">
                Your privacy &amp; cookie choices
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#3D524C]">
                All non-essential analytics and tracking scripts are{' '}
                <strong className="font-semibold text-[#142320]">blocked by default</strong>{' '}
                until you explicitly click Accept. Read our{' '}
                <button
                  type="button"
                  onClick={() => {
                    onCloseForceOpen();
                    onNavigate('cookie-policy');
                  }}
                  className="font-semibold text-[#145C52] underline underline-offset-2 cursor-pointer"
                >
                  Cookie Policy
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => {
                    onCloseForceOpen();
                    onNavigate('privacy');
                  }}
                  className="font-semibold text-[#145C52] underline underline-offset-2 cursor-pointer"
                >
                  Privacy Policy
                </button>
                .
              </p>
            </div>
          </div>

          {forceOpen && preferences.decisionMade && (
            <button
              type="button"
              onClick={onCloseForceOpen}
              aria-label="Close cookie preferences"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#61756F] hover:bg-[#F1F5F9] hover:text-[#142320] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {isMinorLocked && (
          <div className="flex items-start gap-2 rounded-lg border border-[#B8DFD4] bg-[#EAF6EF] px-3.5 py-2.5 text-xs font-medium text-[#145C52]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Minor protection active: behavioral tracking, targeted ads, and non-essential analytics are permanently locked off for this account.
            </span>
          </div>
        )}

        {customizeOpen && (
          <div className="grid grid-cols-1 gap-3 border-t border-[#EFEAE0] pt-4 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-[#E2D9C8] bg-[#F7F3EC] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#142320]">Strictly Essential</span>
                <span className="font-semibold text-[#145C52]">Always on</span>
              </div>
              <p className="mt-1 leading-relaxed text-[#3D524C]">
                Required for sign-in, security headers, reading language, and saving this preference.
              </p>
            </div>

            <label
              className={`rounded-lg border border-[#E2D9C8] p-3 ${
                isMinorLocked ? 'bg-[#F1F5F9] opacity-75' : 'bg-[#FFFDF9] cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#142320]">Analytics</span>
                <input
                  type="checkbox"
                  disabled={isMinorLocked}
                  checked={isMinorLocked ? false : analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="h-4 w-4 accent-[#145C52]"
                />
              </div>
              <p className="mt-1 leading-relaxed text-[#3D524C]">
                Optional aggregated usage metrics. Blocked until you explicitly opt in.
              </p>
            </label>

            <label
              className={`rounded-lg border border-[#E2D9C8] p-3 ${
                isMinorLocked ? 'bg-[#F1F5F9] opacity-75' : 'bg-[#FFFDF9] cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#142320]">Personalization</span>
                <input
                  type="checkbox"
                  disabled={isMinorLocked}
                  checked={isMinorLocked ? false : personalization}
                  onChange={(e) => setPersonalization(e.target.checked)}
                  className="h-4 w-4 accent-[#145C52]"
                />
              </div>
              <p className="mt-1 leading-relaxed text-[#3D524C]">
                Optional non-essential interface hints. Never used for advertising.
              </p>
            </label>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#EFEAE0] pt-3">
          <button
            type="button"
            onClick={() => setCustomizeOpen((prev) => !prev)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-3.5 text-sm font-semibold text-[#3D524C] hover:border-[#142320] hover:text-[#142320] cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {customizeOpen ? 'Hide options' : 'Customize'}
          </button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleEssentialOnly}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[#CFC4AE] bg-[#FFFDF9] px-4 text-sm font-semibold text-[#142320] hover:bg-[#F1F5F9] cursor-pointer"
            >
              Essential only
            </button>

            {customizeOpen && (
              <button
                type="button"
                onClick={handleSaveCustom}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#142320] px-4 text-sm font-semibold text-white hover:bg-[#1E293B] cursor-pointer"
              >
                Save choices
              </button>
            )}

            {!isMinorLocked && (
              <button
                type="button"
                onClick={handleAcceptAll}
                className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#145C52] px-4 text-sm font-semibold text-white hover:bg-[#0E473F] cursor-pointer"
              >
                Accept
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
