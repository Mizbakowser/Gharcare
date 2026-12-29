import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  User,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  type CareAlert,
  type CaregiverLinkRecord,
  type PageId,
  type TextScale,
  type UserProfile,
} from '../types/gharcare';
import { APP_UI_COPY, type AppLanguage } from '../utils/i18n';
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
  translatingPage?: boolean;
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
  chatDrawerOpen?: boolean;
  onOpenChatDrawer?: () => void;
  onToggleChatDrawer?: () => void;
  children: ReactNode;
}

function getProfileInitials(name?: string): string {
  if (!name?.trim()) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function Layout({
  currentPage,
  onNavigate,
  textScale,
  onChangeTextScale,
  language,
  onChangeLanguage,
  translatingPage = false,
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
  chatDrawerOpen = false,
  onOpenChatDrawer,
  onToggleChatDrawer,
  children,
}: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const pageContentRef = useRef<HTMLDivElement | null>(null);
  const profileContainerRef = useRef<HTMLDivElement | null>(null);

  const ui = APP_UI_COPY[language];
  const topBarNav: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: ui.nav.dashboard },
    { id: 'care-plan', label: ui.nav.carePlan },
    { id: 'food-guide', label: ui.nav.foodGuide },
    { id: 'reminders', label: ui.nav.reminders },
  ];
  const drawerPrimaryNav: Array<{ id: PageId; label: string; Icon: typeof Home }> = [
    { id: 'home', label: ui.nav.dashboard, Icon: Home },
    { id: 'care-plan', label: ui.nav.carePlan, Icon: ClipboardCheck },
    { id: 'food-guide', label: ui.nav.foodGuide, Icon: Utensils },
    { id: 'reminders', label: ui.nav.reminders, Icon: AlarmClock },
    { id: 'drill', label: ui.nav.drill, Icon: Moon },
    { id: 'caregiver', label: ui.nav.caregiverHub, Icon: Users },
    { id: 'home-nurse', label: ui.nav.homeNurse, Icon: Stethoscope },
    { id: 'upload', label: ui.nav.uploadSummary, Icon: FileUp },
    { id: 'about', label: ui.nav.about, Icon: Info },
  ];
  const mobileBottomPages: Array<{ id: PageId; label: string; Icon: typeof Home }> = [
    { id: 'home', label: ui.nav.mobileHome, Icon: Home },
    { id: 'care-plan', label: ui.nav.mobilePlan, Icon: ClipboardCheck },
    { id: 'food-guide', label: ui.nav.mobileFood, Icon: Utensils },
    { id: 'reminders', label: ui.nav.mobileRemind, Icon: AlarmClock },
  ];

  const nightMode = currentPage === 'drill';
  const isDark = !nightMode && theme === 'dark';
  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);
  const latestAlert = unacknowledgedAlerts[0];
  const profileInitials = authSignedIn
    ? getProfileInitials(userProfile?.displayName)
    : '';

  useEffect(() => {
    if (!menuOpen && !profileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, profileMenuOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileMenuOpen]);

  const handleNav = (page: PageId) => {
    setMenuOpen(false);
    setProfileMenuOpen(false);
    if (chatDrawerOpen && onToggleChatDrawer) {
      onToggleChatDrawer();
    }
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChatToggle = () => {
    setMenuOpen(false);
    setProfileMenuOpen(false);
    if (onToggleChatDrawer) {
      onToggleChatDrawer();
    } else if (onOpenChatDrawer) {
      onOpenChatDrawer();
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col overflow-x-clip transition-colors duration-200 ${
        nightMode
          ? 'bg-[#081320] text-[#F1F8FA]'
          : 'bg-[#F5F7FB] text-[#0F172A]'
      }`}
    >
      {/* Clean Slide-Over Navigation Drawer (closed by default; pure navigation links only) */}
      <div
        className={`no-print fixed inset-0 z-50 transition-opacity duration-200 ${
          menuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!menuOpen}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMenuOpen(false)}
          className="absolute inset-0 bg-[#09111E]/50 backdrop-blur-[2px]"
        />

        {/* Slide-Over Menu Panel */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`relative flex h-full w-[268px] max-w-[84vw] flex-col border-r shadow-2xl transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            menuOpen ? 'translate-x-0' : '-translate-x-full'
          } ${
            nightMode
              ? 'border-[#1E3750] bg-[#0B192B] text-[#F1F8FA]'
              : 'border-[#1E3352] bg-[#0F1D32] text-[#F8FAFC]'
          }`}
        >
          {/* Drawer Header */}
          <div
            className={`flex h-14 items-center justify-between px-4 border-b ${
              nightMode ? 'border-[#1E3750]' : 'border-[#1E3352]'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              data-no-translate="true"
              className="min-h-[40px] flex items-center text-left cursor-pointer"
            >
              <GharCareLogo nightMode={nightMode} darkSurface={!nightMode} size="sm" />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                nightMode
                  ? 'text-[#A8C0D4] hover:bg-[#132942] hover:text-white'
                  : 'text-[#CBD5E1] hover:bg-[#182E4C] hover:text-white'
              }`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Pure Navigation Links */}
          <nav
            aria-label="All workspace pages"
            className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
          >
            {drawerPrimaryNav.map(({ id, label, Icon }) => {
              const active = currentPage === id && !chatDrawerOpen;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNav(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    nightMode
                      ? active
                        ? 'bg-[#132942] text-[#5EEAD4]'
                        : 'text-[#A8C0D4] hover:bg-[#0F2237] hover:text-[#F1F8FA]'
                      : active
                      ? 'bg-[#182E4C] text-white shadow-[inset_3px_0_0_#5EEAD4]'
                      : 'text-[#CBD5E1] hover:bg-[#1B3252] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      nightMode
                        ? active
                          ? 'text-[#2DD4BF]'
                          : 'text-[#7E99B0]'
                        : active
                        ? 'text-[#5EEAD4]'
                        : 'text-[#94A3B8]'
                    }`}
                    strokeWidth={active ? 2.2 : 1.8}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}

            {(onToggleChatDrawer || onOpenChatDrawer) && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleChatToggle}
                  className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    nightMode
                      ? 'border-[#25415C] bg-[#132942] text-[#F1F8FA] hover:bg-[#173350]'
                      : 'border-[#2A4870] bg-[#182E4C] text-[#F8FAFC] hover:bg-[#1F3B61]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <MessageSquareText
                      className={`h-[18px] w-[18px] shrink-0 ${
                        nightMode ? 'text-[#2DD4BF]' : 'text-[#5EEAD4]'
                      }`}
                      strokeWidth={2.1}
                      aria-hidden="true"
                    />
                    <span className="truncate">{ui.nav.familyChat}</span>
                  </span>
                  {unreadChatCount > 0 && (
                    <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[#DC2626] px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
                      {unreadChatCount > 9 ? '9+' : unreadChatCount}
                    </span>
                  )}
                </button>
              </div>
            )}
          </nav>
        </aside>
      </div>

      {/* Unified Clean Top Bar */}
      <header
        className={`no-print sticky top-0 z-30 border-b ${
          nightMode
            ? 'border-[#1E3750] bg-[#0B192B]/95 backdrop-blur-md'
            : 'border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
          {/* Zone 1: 3-Dashes Menu Trigger + Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen(false);
                setMenuOpen((prev) => !prev);
              }}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={`inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                nightMode
                  ? 'border-[#25415C] bg-[#0F2237] text-[#F1F8FA] hover:bg-[#132942]'
                  : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#EDF2F8]'
              }`}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('home')}
              data-no-translate="true"
              className="min-h-[40px] flex items-center text-left cursor-pointer"
            >
              <GharCareLogo nightMode={nightMode} darkSurface={isDark} size="sm" />
            </button>
          </div>

          {/* Zone 2: Clean 1-Click Laptop Navigation */}
          <nav
            aria-label="Primary quick links"
            className="hidden md:flex items-center gap-6"
          >
            {topBarNav.map((item) => {
              const active = currentPage === item.id && !chatDrawerOpen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative inline-flex h-14 items-center text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    nightMode
                      ? active
                        ? 'text-[#5EEAD4]'
                        : 'text-[#A8C0D4] hover:text-white'
                      : active
                      ? 'text-[#1652A8]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full ${
                        nightMode ? 'bg-[#2DD4BF]' : 'bg-[#1652A8]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Chat (Laptop) + Profile Menu (Account, Theme, Text Size, Privacy, Sign In/Out) */}
          <div className="flex items-center gap-2 shrink-0">
            {(onToggleChatDrawer || onOpenChatDrawer) && (
              <button
                type="button"
                onClick={handleChatToggle}
                aria-pressed={chatDrawerOpen}
                aria-label={ui.nav.familyChat}
                className={`hidden md:inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chatDrawerOpen
                    ? nightMode
                      ? 'bg-[#2DD4BF] text-[#081320]'
                      : 'bg-[#0F1D32] text-white'
                    : nightMode
                    ? 'border border-[#25415C] bg-[#0F2237] text-[#5EEAD4] hover:bg-[#132942]'
                    : 'bg-[#1652A8] text-white hover:bg-[#103F85]'
                }`}
              >
                <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{ui.nav.chatShort}</span>
                {unreadChatCount > 0 && (
                  <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                    {unreadChatCount > 9 ? '9+' : unreadChatCount}
                  </span>
                )}
              </button>
            )}

            {/* Profile Menu Trigger & Popover */}
            <div ref={profileContainerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setProfileMenuOpen((prev) => !prev);
                }}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label={ui.profile.label}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border pl-1.5 pr-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  profileMenuOpen
                    ? nightMode
                      ? 'border-[#2DD4BF] bg-[#132942] text-[#F1F8FA]'
                      : 'border-[#1652A8] bg-[#EAF2FC] text-[#1652A8]'
                    : nightMode
                    ? 'border-[#25415C] bg-[#0F2237] text-[#F1F8FA] hover:bg-[#132942]'
                    : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F5F7FB]'
                }`}
              >
                <span
                  aria-hidden="true"
                  data-no-translate="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    nightMode
                      ? 'bg-[#173350] text-[#5EEAD4]'
                      : authSignedIn
                      ? 'bg-[#1652A8] text-white'
                      : 'bg-[#EDF2F8] text-[#334155]'
                  }`}
                >
                  {profileInitials ? (
                    profileInitials
                  ) : (
                    <User className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {authSignedIn && userProfile?.displayName
                    ? userProfile.displayName.split(/\s+/)[0]
                    : ui.profile.label}
                </span>
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  aria-label="Profile and preferences"
                  className={`absolute right-0 mt-2 w-[280px] max-w-[calc(100vw-2rem)] rounded-2xl border p-4 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.22)] space-y-4 z-50 ${
                    nightMode
                      ? 'border-[#25415C] bg-[#0B192B] text-[#F1F8FA]'
                      : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A]'
                  }`}
                >
                  {/* Account Summary & Linked Patient Selector */}
                  <div
                    className={`border-b pb-3.5 space-y-2.5 ${
                      nightMode ? 'border-[#1E3750]' : 'border-[#EDF2F8]'
                    }`}
                  >
                    {authSignedIn && userProfile ? (
                      <>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {userProfile.displayName}
                          </p>
                          <p
                            className={`text-xs font-medium ${
                              nightMode ? 'text-[#5EEAD4]' : 'text-[#1652A8]'
                            }`}
                          >
                            {userProfile.role === 'patient'
                              ? ui.profile.patientAccount
                              : ui.profile.caregiverAccount}
                          </p>
                        </div>

                        {userProfile.role === 'caregiver' &&
                          linkedPatients.length > 0 && (
                            <div>
                              <label
                                htmlFor="profile-patient-select"
                                className={`mb-1 block text-[11px] font-semibold ${
                                  nightMode ? 'text-[#8BA6BD]' : 'text-[#64748B]'
                                }`}
                              >
                                {ui.profile.viewingPatient}
                              </label>
                              <select
                                id="profile-patient-select"
                                value={activePatientId ?? ''}
                                onChange={(e) => onSelectPatient(e.target.value)}
                                className={`w-full min-h-[38px] rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                                  nightMode
                                    ? 'border-[#25415C] bg-[#081320] text-[#F1F8FA]'
                                    : 'border-[#CBD5E1] bg-[#F5F7FB] text-[#0F172A]'
                                }`}
                              >
                                {linkedPatients.map((link) => (
                                  <option key={link.patientId} value={link.patientId}>
                                    {link.patientName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                      </>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">{ui.profile.guestMode}</p>
                        <p
                          className={`text-xs ${
                            nightMode ? 'text-[#8BA6BD]' : 'text-[#64748B]'
                          }`}
                        >
                          {ui.profile.guestHint}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Appearance: Light / Dark */}
                  <div className="space-y-1.5">
                    <p
                      className={`text-xs font-medium ${
                        nightMode ? 'text-[#8BA6BD]' : 'text-[#64748B]'
                      }`}
                    >
                      {ui.profile.appearance}
                    </p>
                    <div
                      role="group"
                      aria-label={ui.profile.appearance}
                      className={`grid grid-cols-2 gap-1 rounded-xl border p-1 ${
                        nightMode
                          ? 'border-[#1E3750] bg-[#081320]'
                          : 'border-[#E2E8F0] bg-[#F5F7FB]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (theme !== 'light') onToggleTheme();
                        }}
                        aria-pressed={theme === 'light'}
                        className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          theme === 'light'
                            ? nightMode
                              ? 'bg-[#2DD4BF] text-[#081320]'
                              : 'bg-[#1652A8] text-white'
                            : nightMode
                            ? 'text-[#A8C0D4] hover:text-white'
                            : 'text-[#334155] hover:text-[#0F172A]'
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {ui.profile.light}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (theme !== 'dark') onToggleTheme();
                        }}
                        aria-pressed={theme === 'dark'}
                        className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          theme === 'dark'
                            ? nightMode
                              ? 'bg-[#2DD4BF] text-[#081320]'
                              : 'bg-[#1652A8] text-white'
                            : nightMode
                            ? 'text-[#A8C0D4] hover:text-white'
                            : 'text-[#334155] hover:text-[#0F172A]'
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {ui.profile.dark}
                      </button>
                    </div>
                  </div>

                  {/* Text Size: A / A+ / A++ */}
                  <div className="space-y-1.5">
                    <p
                      className={`text-xs font-medium ${
                        nightMode ? 'text-[#8BA6BD]' : 'text-[#64748B]'
                      }`}
                    >
                      {ui.profile.textSize}
                    </p>
                    <div
                      role="group"
                      aria-label={ui.profile.textSize}
                      data-no-translate="true"
                      className={`grid grid-cols-3 gap-1 rounded-xl border p-1 ${
                        nightMode
                          ? 'border-[#1E3750] bg-[#081320]'
                          : 'border-[#E2E8F0] bg-[#F5F7FB]'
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
                          aria-label={`${ui.profile.textSize} ${option.label}`}
                          className={`min-h-[34px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            textScale === option.id
                              ? nightMode
                                ? 'bg-[#2DD4BF] text-[#081320]'
                                : 'bg-[#1652A8] text-white'
                              : nightMode
                              ? 'text-[#A8C0D4] hover:text-white'
                              : 'text-[#334155] hover:text-[#0F172A]'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Privacy & Account Actions */}
                  <div
                    className={`border-t pt-3 space-y-2 ${
                      nightMode ? 'border-[#1E3750]' : 'border-[#EDF2F8]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleNav('privacy-controls')}
                      className={`flex w-full min-h-[38px] items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        nightMode
                          ? 'text-[#A8C0D4] hover:bg-[#132942] hover:text-white'
                          : 'text-[#334155] hover:bg-[#F5F7FB] hover:text-[#0F172A]'
                      }`}
                    >
                      <ShieldCheck
                        className={`h-4 w-4 shrink-0 ${
                          nightMode ? 'text-[#2DD4BF]' : 'text-[#1652A8]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{ui.profile.privacyControls}</span>
                    </button>

                    {!authSignedIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSignIn();
                        }}
                        className={`flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                          nightMode
                            ? 'bg-[#2DD4BF] text-[#081320] hover:bg-[#5EEAD4]'
                            : 'bg-[#1652A8] text-white hover:bg-[#103F85]'
                        }`}
                      >
                        <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {ui.profile.signIn}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSignOut();
                        }}
                        className={`flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                          nightMode
                            ? 'border-[#25415C] bg-[#0F2237] text-[#F1F8FA] hover:bg-[#132942]'
                            : 'border-[#CBD5E1] bg-[#FFFFFF] text-[#334155] hover:bg-[#F5F7FB] hover:text-[#0F172A]'
                        }`}
                      >
                        <LogOut
                          className={`h-4 w-4 shrink-0 ${
                            nightMode ? 'text-[#2DD4BF]' : 'text-[#64748B]'
                          }`}
                          aria-hidden="true"
                        />
                        {ui.profile.signOut}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Quiet Global Medical Disclaimer Strip */}
      <DisclaimerBanner nightMode={nightMode} language={language} />

      {/* Main Centered Content Area */}
      <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 pt-5 pb-28 sm:px-8 sm:pt-7 lg:px-12 lg:pb-20">
        {/* Universal Language Selector & Read Aloud Bar on Every Page */}
        <PageVoiceBar
          language={language}
          onChangeLanguage={onChangeLanguage}
          contentRef={pageContentRef}
          resetKey={currentPage}
          nightMode={nightMode}
          translatingPage={translatingPage}
        />

        {/* Unacknowledged Caregiver Problem Alert */}
        {authSignedIn && latestAlert && (
          <div
            role="status"
            className={`no-print mb-6 rounded-xl border p-4 sm:p-5 ${
              nightMode
                ? 'border-[#7A2F2C] bg-[#241317] text-[#FDECEC]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#0F172A]'
            }`}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <Bell
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    nightMode ? 'text-[#F06A66]' : 'text-[#DC2626]'
                  }`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-1">
                  <p
                    className={`text-xs font-semibold break-words ${
                      nightMode ? 'text-[#F6B4B1]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {ui.alertBanner.urgentAlert}
                    {unacknowledgedAlerts.length > 1
                      ? ui.alertBanner.unseenCount(unacknowledgedAlerts.length)
                      : ''}{' '}
                    · {ui.alertBanner.reportedBy(latestAlert.reportedByName)}
                  </p>
                  <p className="text-base font-bold break-words">
                    {latestAlert.reportedItem}
                  </p>
                  {latestAlert.sourceLine && (
                    <p
                      className={`text-xs break-words ${
                        nightMode ? 'text-[#D6B8B7]' : 'text-[#64748B]'
                      }`}
                    >
                      {ui.alertBanner.sourceLine}: &ldquo;{latestAlert.sourceLine}&rdquo;
                    </p>
                  )}
                  {latestAlert.details && (
                    <p
                      className={`text-sm break-words ${
                        nightMode ? 'text-[#F2D5D4]' : 'text-[#334155]'
                      }`}
                    >
                      {latestAlert.details}
                    </p>
                  )}
                  <p className="pt-0.5 text-sm font-semibold">
                    {ui.alertBanner.contactDoctor}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href="tel:108"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 text-sm font-semibold text-white hover:bg-[#B91C1C] whitespace-nowrap transition-colors"
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  {ui.alertBanner.call108}
                </a>
                {currentPage !== 'caregiver' && (
                  <button
                    type="button"
                    onClick={() => handleNav('caregiver')}
                    className={`inline-flex min-h-[42px] items-center rounded-lg border px-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      nightMode
                        ? 'border-[#543235] bg-[#191014] text-[#FDECEC] hover:bg-[#2B191E]'
                        : 'border-[#FECACA] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#FEF2F2]'
                    }`}
                  >
                    {ui.alertBanner.viewAlerts}
                  </button>
                )}
                {onAcknowledgeAlert && (
                  <button
                    type="button"
                    onClick={() => void onAcknowledgeAlert(latestAlert.id)}
                    className={`inline-flex min-h-[42px] items-center rounded-lg border px-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      nightMode
                        ? 'border-[#543235] bg-[#191014] text-[#FDECEC] hover:bg-[#2B191E]'
                        : 'border-[#FECACA] bg-[#FFFFFF] text-[#0F172A] hover:bg-[#FEF2F2]'
                    }`}
                  >
                    {ui.alertBanner.markAsSeen}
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

      {/* Minimal Footer */}
      <footer
        className={`border-t pb-20 md:pb-8 ${
          nightMode
            ? 'border-[#1E3750] bg-[#0B192B] text-[#C8DCEB]'
            : 'border-[#E2E8F0] bg-[#F5F7FB] text-[#334155]'
        }`}
      >
        <div className="mx-auto max-w-[1080px] px-4 py-6 sm:px-8 lg:px-12 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-1">
              <p
                data-no-translate="true"
                className={`font-display text-base font-semibold ${
                  nightMode ? 'text-[#F1F8FA]' : 'text-[#0F172A]'
                }`}
              >
                GharCare
              </p>
              <p className="text-sm font-medium">{ui.disclaimer}</p>
              <p
                className={`text-xs ${
                  nightMode ? 'text-[#8BA6BD]' : 'text-[#64748B]'
                }`}
              >
                {ui.footerSub}
              </p>
            </div>
          </div>

          <div
            className={`no-print flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t pt-4 text-xs ${
              nightMode
                ? 'border-[#1E3750] text-[#9BB4C8]'
                : 'border-[#E2E8F0] text-[#64748B]'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNav('privacy')}
              className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
            >
              {ui.footer.privacyPolicy}
            </button>
            <button
              type="button"
              onClick={() => handleNav('terms')}
              className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
            >
              {ui.footer.termsOfService}
            </button>
            <button
              type="button"
              onClick={() => handleNav('refund-policy')}
              className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
            >
              {ui.footer.refundPolicy}
            </button>
            <button
              type="button"
              onClick={() => handleNav('cookie-policy')}
              className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
            >
              {ui.footer.cookiePolicy}
            </button>
            {onOpenCookieSettings && (
              <button
                type="button"
                onClick={onOpenCookieSettings}
                className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
              >
                {ui.footer.cookieSettings}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNav('privacy-controls')}
              className="min-h-[34px] font-medium hover:underline whitespace-nowrap cursor-pointer"
            >
              {ui.footer.privacyControls}
            </button>
            <button
              type="button"
              onClick={() => handleNav('grievance')}
              className={`min-h-[34px] font-semibold hover:underline whitespace-nowrap cursor-pointer ${
                nightMode ? 'text-[#5EEAD4]' : 'text-[#1652A8]'
              }`}
            >
              {ui.footer.grievanceOfficer}
            </button>
          </div>
        </div>
      </footer>

      {/* Phone Bottom Navigation (< md) — 5 spacious thumb tabs: Home, Plan, Food, Remind, Chat */}
      <nav
        aria-label="Mobile navigation"
        className={`no-print fixed bottom-0 left-0 right-0 z-40 border-t md:hidden pb-safe shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.1)] ${
          nightMode
            ? 'border-[#1E3750] bg-[#0B192B]/95 backdrop-blur-md'
            : 'border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-md'
        }`}
      >
        <div className="grid grid-cols-5 h-[62px] items-center">
          {mobileBottomPages.map(({ id, label, Icon }) => {
            const active =
              !chatDrawerOpen &&
              (currentPage === id ||
                (id === 'care-plan' && currentPage === 'upload'));
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-full min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  nightMode
                    ? active
                      ? 'text-[#2DD4BF]'
                      : 'text-[#8BA6BD] hover:text-[#F1F8FA]'
                    : active
                    ? 'text-[#1652A8]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 h-[2.5px] w-8 rounded-b-full ${
                      nightMode ? 'bg-[#2DD4BF]' : 'bg-[#1652A8]'
                    }`}
                  />
                )}
                <Icon
                  className="h-5 w-5 shrink-0"
                  strokeWidth={active ? 2.3 : 1.8}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full leading-tight">
                  {label}
                </span>
              </button>
            );
          })}

          {/* 5th Dedicated Thumb-Zone Tab: Family Chat */}
          <button
            type="button"
            onClick={handleChatToggle}
            aria-pressed={chatDrawerOpen}
            aria-label={ui.nav.familyChat}
            className={`relative flex h-full min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              nightMode
                ? chatDrawerOpen
                  ? 'text-[#2DD4BF]'
                  : 'text-[#8BA6BD] hover:text-[#F1F8FA]'
                : chatDrawerOpen
                ? 'text-[#1652A8]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {chatDrawerOpen && (
              <span
                aria-hidden="true"
                className={`absolute top-0 h-[2.5px] w-8 rounded-b-full ${
                  nightMode ? 'bg-[#2DD4BF]' : 'bg-[#1652A8]'
                }`}
              />
            )}
            <span className="relative inline-flex">
              <MessageSquareText
                className="h-5 w-5 shrink-0"
                strokeWidth={chatDrawerOpen ? 2.3 : 1.8}
                aria-hidden="true"
              />
              {unreadChatCount > 0 && (
                <span className="absolute -top-1.5 -right-2 inline-flex min-w-[16px] h-4 items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[9.5px] font-bold text-white tabular-nums">
                  {unreadChatCount > 9 ? '9+' : unreadChatCount}
                </span>
              )}
            </span>
            <span className="truncate max-w-full leading-tight">{ui.nav.mobileChat}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
