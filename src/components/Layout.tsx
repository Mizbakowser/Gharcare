import { useRef, useState, type ReactNode } from 'react';
import {
  AlarmClock,
  Bell,
  ClipboardCheck,
  FileUp,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  PhoneCall,
  ShieldCheck,
  Stethoscope,
  Sun,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  type CareAlert,
  type CaregiverLinkRecord,
  type PageId,
  type TextScale,
  type UserProfile,
} from '../types/gharcare';
import { LANGUAGE_OPTIONS, type AppLanguage } from '../utils/i18n';
import { DisclaimerBanner } from './DisclaimerBanner';
import { GharCareLogo } from './GharCareLogo';
import { PageVoiceBar } from './PageVoiceBar';

interface LayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  textScale: TextScale;
  onChangeTextScale: (scale: TextScale) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  userProfile: UserProfile | null;
  authSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  linkedPatients: CaregiverLinkRecord[];
  activePatientId: string | null;
  onSelectPatient: (patientId: string) => void;
  alerts?: CareAlert[];
  onAcknowledgeAlert?: (alertId: string) => Promise<void>;
  onOpenCookieSettings?: () => void;
  unreadChatCount?: number;
  onOpenChatDrawer?: () => void;
  children: ReactNode;
}

const SIDEBAR_PRIMARY_NAV: Array<{
  id: PageId;
  label: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'care-plan', label: 'Care Plan', Icon: ClipboardCheck },
  { id: 'food-guide', label: 'Food Guide', Icon: Utensils },
  { id: 'reminders', label: 'Reminders', Icon: AlarmClock },
  { id: 'drill', label: '2 AM Drill', Icon: Moon },
  { id: 'caregiver', label: 'Caregiver Hub', Icon: Users },
  { id: 'home-nurse', label: 'Request Home Nurse', Icon: Stethoscope },
  { id: 'upload', label: 'Upload Summary', Icon: FileUp },
  { id: 'about', label: 'About', Icon: Info },
];

const MOBILE_BOTTOM_NAV: Array<{
  id: PageId;
  label: string;
  Icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'care-plan', label: 'Plan', Icon: ClipboardCheck },
  { id: 'food-guide', label: 'Food', Icon: Utensils },
  { id: 'reminders', label: 'Remind', Icon: AlarmClock },
  { id: 'drill', label: 'Drill', Icon: Moon },
  { id: 'caregiver', label: 'Care', Icon: Users },
];

export function Layout({
  currentPage,
  onNavigate,
  textScale,
  onChangeTextScale,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  userProfile,
  authSignedIn,
  onSignIn,
  onSignOut,
  linkedPatients,
  activePatientId,
  onSelectPatient,
  alerts = [],
  onAcknowledgeAlert,
  onOpenCookieSettings,
  unreadChatCount = 0,
  onOpenChatDrawer,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pageContentRef = useRef<HTMLDivElement | null>(null);

  const nightMode = currentPage === 'drill';
  const isDark = !nightMode && theme === 'dark';
  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);
  const latestAlert = unacknowledgedAlerts[0];

  const handleNav = (page: PageId) => {
    setMobileMenuOpen(false);
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row overflow-x-clip transition-colors duration-200 ${
        nightMode
          ? 'bg-[#081320] text-[#EBF4F7]'
          : 'bg-[#F7F3EC] text-[#142320]'
      }`}
    >
      {/* Desktop Left Sidebar (lg+) */}
      <aside
        aria-label="Primary navigation"
        className={`no-print hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto border-r ${
          nightMode
            ? 'border-[#1A3148] bg-[#0B192B] text-[#EBF4F7]'
            : 'border-[#1F443E] bg-[#112A26] text-[#FAF7F1]'
        }`}
      >
        <div
          className={`flex h-16 items-center px-5 border-b ${
            nightMode ? 'border-[#1A3148]' : 'border-[#1F443E]'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="min-h-[44px] flex items-center text-left cursor-pointer"
          >
            <GharCareLogo nightMode={nightMode} darkSurface={!nightMode} size="md" />
          </button>
        </div>

        <nav aria-label="Workspace pages" className="flex-1 px-3 py-4 space-y-1">
          {SIDEBAR_PRIMARY_NAV.map(({ id, label, Icon }) => {
            const active = currentPage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  nightMode
                    ? active
                      ? 'bg-[#132D42] text-[#5EEAD4]'
                      : 'text-[#A8C0D4] hover:bg-[#10243B] hover:text-[#F1F8FA]'
                    : active
                    ? 'bg-[#1C423B] text-[#FFFDF9] shadow-[inset_3px_0_0_#E5B567]'
                    : 'text-[#B4C9C3] hover:bg-[#173631] hover:text-[#FFFDF9]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    nightMode
                      ? active
                        ? 'text-[#2DD4BF]'
                        : 'text-[#7C9BB5]'
                      : active
                      ? 'text-[#E5B567]'
                      : 'text-[#7FA399]'
                  }`}
                  strokeWidth={active ? 2.2 : 1.8}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}

          {onOpenChatDrawer && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenChatDrawer}
                className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  nightMode
                    ? 'border-[#25415C] bg-[#132D42] text-[#EBF4F7] hover:bg-[#193B55]'
                    : 'border-[#2C5B53] bg-[#1A3E38] text-[#FAF7F1] hover:bg-[#224F47]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MessageSquareText
                    className={`h-[18px] w-[18px] shrink-0 ${
                      nightMode ? 'text-[#2DD4BF]' : 'text-[#E5B567]'
                    }`}
                    strokeWidth={2.1}
                    aria-hidden="true"
                  />
                  <span className="truncate">Family Chat</span>
                </span>
                {unreadChatCount > 0 && (
                  <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[#C83E37] px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
                    {unreadChatCount > 9 ? '9+' : unreadChatCount}
                  </span>
                )}
              </button>
            </div>
          )}
        </nav>

        {/* Sidebar Footer Utilities */}
        <div
          className={`p-4 space-y-3 border-t ${
            nightMode ? 'border-[#1A3148]' : 'border-[#1F443E]'
          }`}
        >
          {authSignedIn && userProfile && (
            <div
              className={`rounded-xl border p-3 space-y-2 ${
                nightMode
                  ? 'border-[#1E3750] bg-[#0F2237]'
                  : 'border-[#234C45] bg-[#163530]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate text-[#FAF7F1]">
                  {userProfile.displayName}
                </p>
                <p
                  className={`text-xs font-medium ${
                    nightMode ? 'text-[#5EEAD4]' : 'text-[#E5B567]'
                  }`}
                >
                  {userProfile.role === 'patient' ? 'Patient account' : 'Caregiver account'}
                </p>
              </div>
              {userProfile.role === 'caregiver' && linkedPatients.length > 0 && (
                <div>
                  <label htmlFor="sidebar-patient-select" className="sr-only">
                    Select linked patient
                  </label>
                  <select
                    id="sidebar-patient-select"
                    value={activePatientId ?? ''}
                    onChange={(e) => onSelectPatient(e.target.value)}
                    className={`w-full min-h-[36px] rounded-lg border px-2 py-1 text-xs font-semibold ${
                      nightMode
                        ? 'border-[#274663] bg-[#081320] text-[#EBF4F7]'
                        : 'border-[#2C5B53] bg-[#0E231F] text-[#FAF7F1]'
                    }`}
                  >
                    {linkedPatients.map((link) => (
                      <option key={link.patientId} value={link.patientId}>
                        Viewing: {link.patientName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div>
            <p
              className={`mb-1.5 text-xs font-medium ${
                nightMode ? 'text-[#8BA6BD]' : 'text-[#9CB5AE]'
              }`}
            >
              Language
            </p>
            <div
              role="group"
              aria-label="Sidebar language"
              className={`grid grid-cols-3 gap-1 rounded-lg border p-1 ${
                nightMode
                  ? 'border-[#1E3750] bg-[#081320]'
                  : 'border-[#234C45] bg-[#0C201C]'
              }`}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  aria-pressed={language === opt.id}
                  lang={opt.id}
                  className={`min-h-[34px] rounded-md px-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    language === opt.id
                      ? nightMode
                        ? 'bg-[#2DD4BF] text-[#081320]'
                        : 'bg-[#E5B567] text-[#112A26]'
                      : nightMode
                      ? 'text-[#A8C0D4] hover:text-white'
                      : 'text-[#B4C9C3] hover:text-[#FFFDF9]'
                  }`}
                >
                  {opt.nativeLabel}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p
              className={`mb-1.5 text-xs font-medium ${
                nightMode ? 'text-[#8BA6BD]' : 'text-[#9CB5AE]'
              }`}
            >
              Appearance
            </p>
            <div
              role="group"
              aria-label="Color theme"
              className={`grid grid-cols-2 gap-1 rounded-lg border p-1 ${
                nightMode
                  ? 'border-[#1E3750] bg-[#081320]'
                  : 'border-[#234C45] bg-[#0C201C]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'light') onToggleTheme();
                }}
                aria-pressed={theme === 'light'}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? nightMode
                      ? 'bg-[#2DD4BF] text-[#081320]'
                      : 'bg-[#E5B567] text-[#112A26]'
                    : nightMode
                    ? 'text-[#A8C0D4] hover:text-white'
                    : 'text-[#B4C9C3] hover:text-[#FFFDF9]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Light
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'dark') onToggleTheme();
                }}
                aria-pressed={theme === 'dark'}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? nightMode
                      ? 'bg-[#2DD4BF] text-[#081320]'
                      : 'bg-[#E5B567] text-[#112A26]'
                    : nightMode
                    ? 'text-[#A8C0D4] hover:text-white'
                    : 'text-[#B4C9C3] hover:text-[#FFFDF9]'
                }`}
              >
                <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Dark
              </button>
            </div>
          </div>

          <div>
            <p
              className={`mb-1.5 text-xs font-medium ${
                nightMode ? 'text-[#8BA6BD]' : 'text-[#9CB5AE]'
              }`}
            >
              Text size
            </p>
            <div
              role="group"
              aria-label="Text size"
              className={`grid grid-cols-3 gap-1 rounded-lg border p-1 ${
                nightMode
                  ? 'border-[#1E3750] bg-[#081320]'
                  : 'border-[#234C45] bg-[#0C201C]'
              }`}
            >
              {(
                [
                  { id: 'standard', label: 'A' },
                  { id: 'large', label: 'A+' },
                  { id: 'xlarge', label: 'A++' },
                ] as Array<{ id: TextScale; label: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onChangeTextScale(option.id)}
                  aria-pressed={textScale === option.id}
                  aria-label={`Text size ${option.id}`}
                  className={`min-h-[34px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    textScale === option.id
                      ? nightMode
                        ? 'bg-[#2DD4BF] text-[#081320]'
                        : 'bg-[#E5B567] text-[#112A26]'
                      : nightMode
                      ? 'text-[#A8C0D4] hover:text-white'
                      : 'text-[#B4C9C3] hover:text-[#FFFDF9]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNav('privacy-controls')}
            className={`flex w-full min-h-[38px] items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              nightMode
                ? 'text-[#A8C0D4] hover:bg-[#10243B] hover:text-white'
                : 'text-[#B4C9C3] hover:bg-[#173631] hover:text-[#FFFDF9]'
            }`}
          >
            <ShieldCheck
              className={`h-4 w-4 shrink-0 ${
                nightMode ? 'text-[#2DD4BF]' : 'text-[#E5B567]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">Privacy &amp; Data Controls</span>
          </button>

          {!authSignedIn ? (
            <button
              type="button"
              onClick={onSignIn}
              className={`flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors cursor-pointer ${
                nightMode
                  ? 'bg-[#2DD4BF] text-[#081320] hover:bg-[#5EEAD4]'
                  : 'bg-[#E5B567] text-[#112A26] hover:bg-[#EDC37D]'
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              Sign in
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOut}
              className={`flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                nightMode
                  ? 'border-[#25415C] bg-[#0F2237] text-[#EBF4F7] hover:bg-[#152E47]'
                  : 'border-[#28534B] bg-[#163530] text-[#FAF7F1] hover:bg-[#1D433C]'
              }`}
            >
              <LogOut
                className={`h-4 w-4 shrink-0 ${
                  nightMode ? 'text-[#2DD4BF]' : 'text-[#E5B567]'
                }`}
                aria-hidden="true"
              />
              Sign out
            </button>
          )}
        </div>
      </aside>

      {/* Right Column: Mobile Header + Disclaimer + Main + Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile / Tablet Top Header (< lg) */}
        <header
          className={`no-print sticky top-0 z-30 border-b lg:hidden ${
            nightMode
              ? 'border-[#1A3148] bg-[#0B192B]/95 backdrop-blur-md'
              : 'border-[#E2D9C8] bg-[#FFFDF9]/95 backdrop-blur-md'
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-2 px-4">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="min-h-[44px] flex items-center text-left cursor-pointer"
            >
              <GharCareLogo nightMode={nightMode} darkSurface={isDark} size="sm" />
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenChatDrawer && (
                <button
                  type="button"
                  onClick={onOpenChatDrawer}
                  aria-label={
                    unreadChatCount > 0
                      ? `Open Family Care Chat (${unreadChatCount} unread)`
                      : 'Open Family Care Chat'
                  }
                  className={`relative inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    nightMode
                      ? 'border-[#25415C] bg-[#0F2237] text-[#2DD4BF]'
                      : 'border-[#145C52] bg-[#E6F1ED] text-[#145C52] hover:bg-[#D5E7E1]'
                  }`}
                >
                  <MessageSquareText className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                  <span className="hidden xs:inline sm:inline">Chat</span>
                  {unreadChatCount > 0 && (
                    <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#C83E37] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                      {unreadChatCount > 9 ? '9+' : unreadChatCount}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-pressed={theme === 'dark'}
                className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  nightMode
                    ? 'border-[#25415C] bg-[#0F2237] text-[#2DD4BF]'
                    : 'border-[#E2D9C8] bg-[#FFFDF9] text-[#145C52] hover:bg-[#EFEAE0]'
                }`}
              >
                {theme === 'dark' ? (
                  <Sun className="h-[18px] w-[18px] text-[#E5B567]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>
              {!authSignedIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className={`inline-flex min-h-[38px] items-center justify-center rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    nightMode
                      ? 'bg-[#2DD4BF] text-[#081320]'
                      : 'bg-[#145C52] text-[#FFFDF9] hover:bg-[#0E473F]'
                  }`}
                >
                  Sign in
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  nightMode
                    ? 'border-[#25415C] bg-[#0F2237] text-[#EBF4F7]'
                    : 'border-[#E2D9C8] bg-[#FFFDF9] text-[#142320]'
                }`}
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Menu Drawer */}
          {mobileMenuOpen && (
            <div
              className={`border-t px-4 py-4 space-y-4 max-h-[calc(100vh-3.5rem-62px)] overflow-y-auto ${
                nightMode
                  ? 'border-[#1A3148] bg-[#0B192B]'
                  : 'border-[#E2D9C8] bg-[#FFFDF9]'
              }`}
            >
              <nav aria-label="All pages" className="grid grid-cols-1 gap-1">
                {SIDEBAR_PRIMARY_NAV.map(({ id, label, Icon }) => {
                  const active = currentPage === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNav(id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors cursor-pointer ${
                        nightMode
                          ? active
                            ? 'bg-[#132D42] text-[#5EEAD4]'
                            : 'text-[#C2D6E6]'
                          : active
                          ? 'bg-[#E6F1ED] text-[#145C52]'
                          : 'text-[#142320]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </nav>

              <div
                className={`border-t pt-3 space-y-3 ${
                  nightMode ? 'border-[#1A3148]' : 'border-[#E2D9C8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-medium ${
                      nightMode ? 'text-[#8BA6BD]' : 'text-[#61756F]'
                    }`}
                  >
                    Language
                  </span>
                  <div
                    role="group"
                    aria-label="Mobile language"
                    className={`inline-flex items-center gap-1 rounded-lg border p-1 ${
                      nightMode
                        ? 'border-[#1E3750] bg-[#081320]'
                        : 'border-[#E2D9C8] bg-[#F7F3EC]'
                    }`}
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeLanguage(opt.id)}
                        aria-pressed={language === opt.id}
                        lang={opt.id}
                        className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold cursor-pointer ${
                          language === opt.id
                            ? nightMode
                              ? 'bg-[#2DD4BF] text-[#081320]'
                              : 'bg-[#145C52] text-[#FFFDF9]'
                            : nightMode
                            ? 'text-[#A8C0D4]'
                            : 'text-[#3D524C]'
                        }`}
                      >
                        {opt.nativeLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-medium ${
                      nightMode ? 'text-[#8BA6BD]' : 'text-[#61756F]'
                    }`}
                  >
                    Appearance
                  </span>
                  <div
                    role="group"
                    aria-label="Mobile color theme"
                    className={`inline-flex items-center gap-1 rounded-lg border p-1 ${
                      nightMode
                        ? 'border-[#1E3750] bg-[#081320]'
                        : 'border-[#E2D9C8] bg-[#F7F3EC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'light') onToggleTheme();
                      }}
                      aria-pressed={theme === 'light'}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold cursor-pointer ${
                        theme === 'light'
                          ? nightMode
                            ? 'bg-[#2DD4BF] text-[#081320]'
                            : 'bg-[#145C52] text-[#FFFDF9]'
                          : nightMode
                          ? 'text-[#A8C0D4]'
                          : 'text-[#3D524C]'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      Light
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (theme !== 'dark') onToggleTheme();
                      }}
                      aria-pressed={theme === 'dark'}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold cursor-pointer ${
                        theme === 'dark'
                          ? nightMode
                            ? 'bg-[#2DD4BF] text-[#081320]'
                            : 'bg-[#145C52] text-[#FFFDF9]'
                          : nightMode
                          ? 'text-[#A8C0D4]'
                          : 'text-[#3D524C]'
                      }`}
                    >
                      <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      Dark
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-medium ${
                      nightMode ? 'text-[#8BA6BD]' : 'text-[#61756F]'
                    }`}
                  >
                    Text size
                  </span>
                  <div
                    role="group"
                    aria-label="Mobile text size"
                    className={`inline-flex items-center gap-1 rounded-lg border p-1 ${
                      nightMode
                        ? 'border-[#1E3750] bg-[#081320]'
                        : 'border-[#E2D9C8] bg-[#F7F3EC]'
                    }`}
                  >
                    {(
                      [
                        { id: 'standard', label: 'Standard' },
                        { id: 'large', label: 'Large' },
                        { id: 'xlarge', label: 'XL' },
                      ] as Array<{ id: TextScale; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeTextScale(opt.id)}
                        aria-pressed={textScale === opt.id}
                        className={`min-h-[34px] rounded-md px-2.5 text-xs font-semibold cursor-pointer ${
                          textScale === opt.id
                            ? nightMode
                              ? 'bg-[#2DD4BF] text-[#081320]'
                              : 'bg-[#145C52] text-[#FFFDF9]'
                            : nightMode
                            ? 'text-[#A8C0D4]'
                            : 'text-[#3D524C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNav('privacy-controls')}
                    className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                      nightMode
                        ? 'border-[#25415C] bg-[#0F2237] text-[#EBF4F7]'
                        : 'border-[#E2D9C8] bg-[#F7F3EC] text-[#142320]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Privacy &amp; Data
                  </button>
                  {authSignedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onSignOut();
                      }}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                        nightMode
                          ? 'border-[#25415C] bg-[#0F2237] text-[#EBF4F7]'
                          : 'border-[#CFC4AE] bg-[#FFFDF9] text-[#142320]'
                      }`}
                    >
                      <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Sign out
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Global Disclaimer Strip */}
        <DisclaimerBanner nightMode={nightMode} />

        {/* Main Content Area */}
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pt-5 pb-32 sm:px-7 sm:pt-7 lg:px-10 lg:pb-20">
          {/* Universal Language Selector & Read Aloud Bar on Every Page */}
          <PageVoiceBar
            language={language}
            onChangeLanguage={onChangeLanguage}
            contentRef={pageContentRef}
            resetKey={currentPage}
            nightMode={nightMode}
          />

          {/* Compact Mobile Signed-In Caregiver Patient Selector (< lg) */}
          {authSignedIn && userProfile && (
            <div
              className={`no-print mb-5 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-sm lg:hidden ${
                nightMode
                  ? 'border-[#1A3148] text-[#A8C0D4]'
                  : 'border-[#E2D9C8] text-[#3D524C]'
              }`}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <strong
                  className={`font-semibold truncate ${
                    nightMode ? 'text-[#F1F8FA]' : 'text-[#142320]'
                  }`}
                >
                  {userProfile.displayName}
                </strong>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-medium ${
                    nightMode ? 'text-[#5EEAD4]' : 'text-[#145C52]'
                  }`}
                >
                  {userProfile.role === 'patient' ? 'Patient' : 'Caregiver'}
                </span>
              </div>

              {userProfile.role === 'caregiver' && linkedPatients.length > 0 && (
                <div className="w-full sm:w-auto">
                  <label htmlFor="mobile-patient-select" className="sr-only">
                    Select linked patient
                  </label>
                  <select
                    id="mobile-patient-select"
                    value={activePatientId ?? ''}
                    onChange={(e) => onSelectPatient(e.target.value)}
                    className={`w-full sm:w-auto min-h-[38px] rounded-md border px-2.5 py-1 text-sm font-semibold ${
                      nightMode
                        ? 'border-[#25415C] bg-[#0F2237] text-[#EBF4F7]'
                        : 'border-[#CFC4AE] bg-[#FFFDF9] text-[#142320]'
                    }`}
                  >
                    {linkedPatients.map((link) => (
                      <option key={link.patientId} value={link.patientId}>
                        Viewing: {link.patientName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Unacknowledged Caregiver Problem Alert (Urgent — Coral Crimson accent) */}
          {authSignedIn && latestAlert && (
            <div
              role="status"
              className={`no-print mb-6 rounded-xl border p-4 sm:p-5 ${
                nightMode
                  ? 'border-[#7A2F2C] bg-[#241317] text-[#FDECEC]'
                  : 'border-[#F0C4C0] bg-[#FDF0EE] text-[#142320]'
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <Bell
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      nightMode ? 'text-[#F06A66]' : 'text-[#C83E37]'
                    }`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-1">
                    <p
                      className={`text-xs font-semibold break-words ${
                        nightMode ? 'text-[#F6B4B1]' : 'text-[#A62C26]'
                      }`}
                    >
                      Urgent in-app alert
                      {unacknowledgedAlerts.length > 1
                        ? ` (${unacknowledgedAlerts.length} unseen)`
                        : ''}{' '}
                      · Reported by {latestAlert.reportedByName}
                    </p>
                    <p lang="en" className="text-base font-bold break-words">
                      {latestAlert.reportedItem}
                    </p>
                    {latestAlert.sourceLine && (
                      <p
                        lang="en"
                        className={`text-xs break-words ${
                          nightMode ? 'text-[#D6B8B7]' : 'text-[#61756F]'
                        }`}
                      >
                        Source line: &ldquo;{latestAlert.sourceLine}&rdquo;
                      </p>
                    )}
                    {latestAlert.details && (
                      <p
                        className={`text-sm break-words ${
                          nightMode ? 'text-[#F2D5D4]' : 'text-[#3D524C]'
                        }`}
                      >
                        {latestAlert.details}
                      </p>
                    )}
                    <p className="pt-0.5 text-sm font-semibold">
                      Please contact the doctor, or call 108 in an emergency.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href="tel:108"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#C83E37] px-3.5 text-sm font-semibold text-white hover:bg-[#A82F29] whitespace-nowrap transition-colors"
                  >
                    <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    Call 108
                  </a>
                  {currentPage !== 'caregiver' && (
                    <button
                      type="button"
                      onClick={() => handleNav('caregiver')}
                      className={`inline-flex min-h-[42px] items-center rounded-lg border px-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        nightMode
                          ? 'border-[#543235] bg-[#191014] text-[#FDECEC] hover:bg-[#2B191E]'
                          : 'border-[#E6B8B5] bg-[#FFFDF9] text-[#142320] hover:bg-[#FFF8F7]'
                      }`}
                    >
                      View alerts
                    </button>
                  )}
                  {onAcknowledgeAlert && (
                    <button
                      type="button"
                      onClick={() => void onAcknowledgeAlert(latestAlert.id)}
                      className={`inline-flex min-h-[42px] items-center rounded-lg border px-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        nightMode
                          ? 'border-[#543235] bg-[#191014] text-[#FDECEC] hover:bg-[#2B191E]'
                          : 'border-[#E6B8B5] bg-[#FFFDF9] text-[#142320] hover:bg-[#FFF8F7]'
                      }`}
                    >
                      Mark as seen
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div ref={pageContentRef} data-page-content="true">
            {children}
          </div>
        </main>

        {/* Clean Warm Porcelain Footer */}
        <footer
          className={`border-t pb-20 lg:pb-8 ${
            nightMode
              ? 'border-[#1A3148] bg-[#0B192B] text-[#C8DCEB]'
              : 'border-[#E2D9C8] bg-[#FFFDF9] text-[#3D524C]'
          }`}
        >
          <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8 space-y-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl space-y-1">
                <p
                  className={`font-display text-base font-semibold ${
                    nightMode ? 'text-[#F1F8FA]' : 'text-[#142320]'
                  }`}
                >
                  GharCare
                </p>
                <p className="text-sm font-medium">{MANDATORY_DISCLAIMER}</p>
                <p
                  className={`text-xs ${
                    nightMode ? 'text-[#8BA6BD]' : 'text-[#61756F]'
                  }`}
                >
                  Always confirm medication doses and warning signs with your doctor or licensed pharmacist.
                </p>
              </div>
            </div>

            <div
              className={`no-print flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t pt-4 text-xs ${
                nightMode
                  ? 'border-[#1A3148] text-[#9BB4C8]'
                  : 'border-[#E2D9C8] text-[#61756F]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleNav('privacy')}
                className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => handleNav('terms')}
                className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
              >
                Terms of Service
              </button>
              <button
                type="button"
                onClick={() => handleNav('refund-policy')}
                className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
              >
                Refund Policy
              </button>
              <button
                type="button"
                onClick={() => handleNav('cookie-policy')}
                className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
              >
                Cookie Policy
              </button>
              {onOpenCookieSettings && (
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
                >
                  Cookie Settings
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNav('privacy-controls')}
                className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
              >
                Privacy &amp; Data Controls
              </button>
              <button
                type="button"
                onClick={() => handleNav('grievance')}
                className={`min-h-[34px] font-semibold hover:underline whitespace-nowrap cursor-pointer ${
                  nightMode ? 'text-[#5EEAD4]' : 'text-[#145C52]'
                }`}
              >
                Grievance Officer / Data Protection Contact
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Phone & Tablet Bottom Navigation (< lg) — 6 balanced tabs including Food Guide */}
      <nav
        aria-label="Mobile navigation"
        className={`no-print fixed bottom-0 left-0 right-0 z-40 border-t lg:hidden pb-safe shadow-[0_-4px_20px_-8px_rgba(17,42,38,0.12)] ${
          nightMode
            ? 'border-[#1A3148] bg-[#0B192B]/95 backdrop-blur-md'
            : 'border-[#E2D9C8] bg-[#FFFDF9]/95 backdrop-blur-md'
        }`}
      >
        <div className="grid grid-cols-6 h-[62px] items-center">
          {MOBILE_BOTTOM_NAV.map(({ id, label, Icon }) => {
            const active =
              currentPage === id ||
              (id === 'care-plan' && currentPage === 'upload') ||
              (id === 'caregiver' && currentPage === 'home-nurse');
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer ${
                  nightMode
                    ? active
                      ? 'text-[#2DD4BF]'
                      : 'text-[#8BA6BD] hover:text-[#F1F8FA]'
                    : active
                    ? 'text-[#145C52]'
                    : 'text-[#61756F] hover:text-[#142320]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 h-[2.5px] w-7 rounded-b-full ${
                      nightMode ? 'bg-[#2DD4BF]' : 'bg-[#145C52]'
                    }`}
                  />
                )}
                <Icon
                  className="h-[18px] w-[18px] sm:h-5 sm:w-5 shrink-0"
                  strokeWidth={active ? 2.3 : 1.8}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full leading-tight">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
