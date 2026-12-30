import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlarmClock,
  Bell,
  Building2,
  ClipboardCheck,
  FileUp,
  HeartHandshake,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  PanelRight,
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
import type { WorkspaceAudience } from './ui/DesignSystem';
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
  workspaceView?: WorkspaceAudience;
  onChangeWorkspaceView?: (view: WorkspaceAudience) => void;
  rightPanel?: ReactNode;
  rightPanelOpen?: boolean;
  onToggleRightPanel?: () => void;
  activePatientName?: string;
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
  workspaceView = 'patient-family',
  onChangeWorkspaceView,
  rightPanel,
  rightPanelOpen = false,
  onToggleRightPanel,
  activePatientName,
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
  const isClinical = workspaceView === 'hospital-staff';
  const nightMode = currentPage === 'drill';
  const isDark = !nightMode && theme === 'dark';
  const darkSidebar = nightMode || isClinical;

  const primaryCareNav: Array<{ id: PageId; label: string; Icon: typeof Home }> = [
    { id: 'home', label: ui.nav.dashboard, Icon: Home },
    { id: 'care-plan', label: ui.nav.carePlan, Icon: ClipboardCheck },
    { id: 'reminders', label: ui.nav.reminders, Icon: AlarmClock },
    { id: 'food-guide', label: ui.nav.foodGuide, Icon: Utensils },
    { id: 'drill', label: ui.nav.drill, Icon: Moon },
  ];

  const coordinationNav: Array<{ id: PageId; label: string; Icon: typeof Home }> = [
    { id: 'upload', label: ui.nav.uploadSummary, Icon: FileUp },
    { id: 'caregiver', label: ui.nav.caregiverHub, Icon: Users },
    { id: 'home-nurse', label: ui.nav.homeNurse, Icon: Stethoscope },
    { id: 'about', label: ui.nav.about, Icon: Info },
  ];

  const allNavLabels: Record<PageId, string> = {
    home: ui.nav.dashboard,
    'care-plan': ui.nav.carePlan,
    reminders: ui.nav.reminders,
    'food-guide': ui.nav.foodGuide,
    drill: ui.nav.drill,
    upload: ui.nav.uploadSummary,
    caregiver: ui.nav.caregiverHub,
    'home-nurse': ui.nav.homeNurse,
    about: ui.nav.about,
    privacy: ui.footer.privacyPolicy,
    terms: ui.footer.termsOfService,
    'refund-policy': ui.footer.refundPolicy,
    'cookie-policy': ui.footer.cookiePolicy,
    grievance: ui.footer.grievanceOfficer,
    'privacy-controls': ui.footer.privacyControls,
  };

  const mobileBottomPages: Array<{ id: PageId; label: string; Icon: typeof Home }> = [
    { id: 'home', label: ui.nav.mobileHome, Icon: Home },
    { id: 'care-plan', label: ui.nav.mobilePlan, Icon: ClipboardCheck },
    { id: 'food-guide', label: ui.nav.mobileFood, Icon: Utensils },
    { id: 'reminders', label: ui.nav.mobileRemind, Icon: AlarmClock },
  ];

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

  const renderSidebarNavContent = (onCloseDrawer?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Sidebar Brand Header */}
      <div
        className={`flex h-14 items-center justify-between px-4 border-b shrink-0 ${
          darkSidebar ? 'border-[#1D374E]' : 'border-[#DCEAE6]'
        }`}
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          data-no-translate="true"
          className="min-h-[40px] flex items-center text-left cursor-pointer"
        >
          <GharCareLogo
            nightMode={nightMode}
            darkSurface={darkSidebar || isDark}
            size="sm"
          />
        </button>

        {onCloseDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close navigation menu"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              darkSidebar
                ? 'text-[#A8C0D4] hover:bg-[#19354C] hover:text-white'
                : 'text-[#5B7083] hover:bg-[#EBF5F2] hover:text-[#0F2537]'
            }`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Distinct Workspace Experience Switcher: Patients & Families vs Hospital Staff & Admin */}
      {onChangeWorkspaceView && !nightMode && (
        <div
          className={`px-3 pt-3.5 pb-2 border-b shrink-0 ${
            darkSidebar ? 'border-[#1D374E]' : 'border-[#EBF5F2]'
          }`}
        >
          <p
            className={`px-1 pb-1.5 text-[11px] font-semibold ${
              darkSidebar ? 'text-[#8BA3B5]' : 'text-[#5B7083]'
            }`}
          >
            Workspace view
          </p>
          <div
            role="group"
            aria-label="Workspace visual experience"
            className={`grid grid-cols-2 gap-1 rounded-xl p-1 border ${
              darkSidebar
                ? 'border-[#1D374E] bg-[#0A1824]'
                : 'border-[#DCEAE6] bg-[#F4FAF8]'
            }`}
          >
            <button
              type="button"
              onClick={() => onChangeWorkspaceView('patient-family')}
              aria-pressed={!isClinical}
              className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !isClinical
                  ? 'bg-[#0D6E6E] text-white shadow-xs'
                  : darkSidebar
                  ? 'text-[#A8C0D4] hover:text-white'
                  : 'text-[#5B7083] hover:text-[#0F2537]'
              }`}
            >
              <HeartHandshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Family</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeWorkspaceView('hospital-staff')}
              aria-pressed={isClinical}
              className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isClinical
                  ? 'bg-[#0D6E6E] text-white shadow-xs'
                  : darkSidebar
                  ? 'text-[#A8C0D4] hover:text-white'
                  : 'text-[#5B7083] hover:text-[#0F2537]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Clinical</span>
            </button>
          </div>
        </div>
      )}

      {/* Navigation Sections */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        <div className="space-y-1">
          <p
            className={`px-3 pb-1 text-[11px] font-semibold ${
              darkSidebar ? 'text-[#7F98AB]' : 'text-[#5B7083]'
            }`}
          >
            {isClinical ? 'Clinical Overview' : 'Daily Care'}
          </p>
          {primaryCareNav.map(({ id, label, Icon }) => {
            const active = currentPage === id && !chatDrawerOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  darkSidebar
                    ? active
                      ? 'bg-[#163148] text-white shadow-[inset_3px_0_0_#2DD4BF]'
                      : 'text-[#B5C9D8] hover:bg-[#142D42] hover:text-white'
                    : active
                    ? 'bg-[#E6F5F3] text-[#095555]'
                    : 'text-[#344B5E] hover:bg-[#F4FAF8] hover:text-[#0F2537]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    darkSidebar
                      ? active
                        ? 'text-[#5EEAD4]'
                        : 'text-[#7F98AB]'
                      : active
                      ? 'text-[#0D6E6E]'
                      : 'text-[#5B7083]'
                  }`}
                  strokeWidth={active ? 2.2 : 1.85}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <p
            className={`px-3 pb-1 text-[11px] font-semibold ${
              darkSidebar ? 'text-[#7F98AB]' : 'text-[#5B7083]'
            }`}
          >
            {isClinical ? 'Discharge & Coordination' : 'Records & Support'}
          </p>
          {coordinationNav.map(({ id, label, Icon }) => {
            const active = currentPage === id && !chatDrawerOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  darkSidebar
                    ? active
                      ? 'bg-[#163148] text-white shadow-[inset_3px_0_0_#2DD4BF]'
                      : 'text-[#B5C9D8] hover:bg-[#142D42] hover:text-white'
                    : active
                    ? 'bg-[#E6F5F3] text-[#095555]'
                    : 'text-[#344B5E] hover:bg-[#F4FAF8] hover:text-[#0F2537]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    darkSidebar
                      ? active
                        ? 'text-[#5EEAD4]'
                        : 'text-[#7F98AB]'
                      : active
                      ? 'text-[#0D6E6E]'
                      : 'text-[#5B7083]'
                  }`}
                  strokeWidth={active ? 2.2 : 1.85}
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
                className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  darkSidebar
                    ? 'border-[#1D374E] bg-[#142D42] text-[#F2F8F9] hover:bg-[#1A3B56]'
                    : 'border-[#B7E1DC] bg-[#E6F5F3]/75 text-[#095555] hover:bg-[#E6F5F3]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MessageSquareText
                    className={`h-[18px] w-[18px] shrink-0 ${
                      darkSidebar ? 'text-[#5EEAD4]' : 'text-[#0D6E6E]'
                    }`}
                    strokeWidth={2.1}
                    aria-hidden="true"
                  />
                  <span className="truncate">{ui.nav.familyChat}</span>
                </span>
                {unreadChatCount > 0 && (
                  <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[#D14338] px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
                    {unreadChatCount > 9 ? '9+' : unreadChatCount}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </nav>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex overflow-x-clip transition-colors duration-200 ${
        nightMode
          ? 'bg-[#081320] text-[#F1F8FA]'
          : isClinical
          ? 'bg-[#F6F9FA] text-[#0F2537]'
          : 'bg-[#F4FAF8] text-[#0F2537]'
      }`}
    >
      {/* Persistent Desktop Sidebar (lg+) */}
      <aside
        aria-label="Primary sidebar navigation"
        className={`no-print hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col sticky top-0 h-screen border-r transition-colors duration-200 ${
          nightMode
            ? 'border-[#1E3750] bg-[#0B192B] text-[#F1F8FA]'
            : isClinical
            ? 'border-[#1D374E] bg-[#0F2537] text-[#F2F8F9]'
            : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#0F2537]'
        }`}
      >
        {renderSidebarNavContent()}
      </aside>

      {/* Mobile & Tablet Slide-Over Navigation Drawer (< lg) */}
      <div
        className={`no-print fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          menuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className="absolute inset-0 bg-[#0F2537]/50 backdrop-blur-[2px]"
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`relative flex h-full w-[272px] max-w-[85vw] flex-col border-r shadow-2xl transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            menuOpen ? 'translate-x-0' : '-translate-x-full'
          } ${
            nightMode
              ? 'border-[#1E3750] bg-[#0B192B] text-[#F1F8FA]'
              : isClinical
              ? 'border-[#1D374E] bg-[#0F2537] text-[#F2F8F9]'
              : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#0F2537]'
          }`}
        >
          {renderSidebarNavContent(() => setMenuOpen(false))}
        </aside>
      </div>

      {/* Right Workspace Column: Top Bar + Main Content + Optional Right Panel + Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Healthcare SaaS Top Bar */}
        <header
          className={`no-print sticky top-0 z-30 border-b ${
            nightMode
              ? 'border-[#1E3750] bg-[#0B192B]/95 backdrop-blur-md'
              : 'border-[#DCEAE6] bg-[#FFFFFF]/95 backdrop-blur-md'
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            {/* Left Zone: Mobile Menu + Brand OR Desktop Breadcrumb */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setMenuOpen((prev) => !prev);
                }}
                aria-expanded={menuOpen}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className={`lg:hidden inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  nightMode
                    ? 'border-[#25415C] bg-[#0F2237] text-[#F1F8FA] hover:bg-[#132942]'
                    : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#0F2537] hover:bg-[#EBF5F2]'
                }`}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => handleNav('home')}
                data-no-translate="true"
                className="lg:hidden min-h-[40px] flex items-center text-left cursor-pointer"
              >
                <GharCareLogo nightMode={nightMode} darkSurface={isDark} size="sm" />
              </button>

              {/* Desktop Contextual Breadcrumb */}
              <div className="hidden lg:flex items-center gap-2 min-w-0 text-sm">
                <span
                  className={`font-medium whitespace-nowrap ${
                    nightMode ? 'text-[#8BA6BD]' : 'text-[#5B7083]'
                  }`}
                >
                  {isClinical ? 'Clinical Portal' : 'Care Workspace'}
                </span>
                <span
                  aria-hidden="true"
                  className={nightMode ? 'text-[#2C4D65]' : 'text-[#C2D9D3]'}
                >
                  /
                </span>
                <span
                  className={`font-display font-semibold truncate ${
                    nightMode ? 'text-[#F1F8FA]' : 'text-[#0F2537]'
                  }`}
                >
                  {allNavLabels[currentPage] ?? ui.nav.dashboard}
                </span>
                {activePatientName && (
                  <>
                    <span
                      aria-hidden="true"
                      className={nightMode ? 'text-[#2C4D65]' : 'text-[#C2D9D3]'}
                    >
                      ·
                    </span>
                    <span
                      className={`truncate max-w-[200px] text-xs font-medium ${
                        nightMode ? 'text-[#5EEAD4]' : 'text-[#0D6E6E]'
                      }`}
                    >
                      {activePatientName}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Right Zone: Chat + Optional Info Panel Toggle + Profile Popover */}
            <div className="flex items-center gap-2 shrink-0">
              {(onToggleChatDrawer || onOpenChatDrawer) && (
                <button
                  type="button"
                  onClick={handleChatToggle}
                  aria-pressed={chatDrawerOpen}
                  aria-label={ui.nav.familyChat}
                  className={`hidden md:inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chatDrawerOpen
                      ? nightMode
                        ? 'bg-[#2DD4BF] text-[#081320]'
                        : 'bg-[#0F2537] text-white'
                      : nightMode
                      ? 'border border-[#25415C] bg-[#0F2237] text-[#5EEAD4] hover:bg-[#132942]'
                      : 'bg-[#0D6E6E] text-white hover:bg-[#095555]'
                  }`}
                >
                  <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{ui.nav.chatShort}</span>
                  {unreadChatCount > 0 && (
                    <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#D14338] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                      {unreadChatCount > 9 ? '9+' : unreadChatCount}
                    </span>
                  )}
                </button>
              )}

              {rightPanel && onToggleRightPanel && !nightMode && (
                <button
                  type="button"
                  onClick={onToggleRightPanel}
                  aria-pressed={rightPanelOpen}
                  aria-label={rightPanelOpen ? 'Hide context panel' : 'Show context panel'}
                  title={rightPanelOpen ? 'Hide context panel' : 'Show context panel'}
                  className={`hidden xl:inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    rightPanelOpen
                      ? 'border-[#B7E1DC] bg-[#E6F5F3] text-[#0D6E6E]'
                      : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#5B7083] hover:text-[#0F2537] hover:bg-[#F4FAF8]'
                  }`}
                >
                  <PanelRight className="h-4 w-4" aria-hidden="true" />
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
                        : 'border-[#0D6E6E] bg-[#E6F5F3] text-[#095555]'
                      : nightMode
                      ? 'border-[#25415C] bg-[#0F2237] text-[#F1F8FA] hover:bg-[#132942]'
                      : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#0F2537] hover:border-[#C2D9D3] hover:bg-[#F4FAF8]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    data-no-translate="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      nightMode
                        ? 'bg-[#103239] text-[#5EEAD4]'
                        : authSignedIn
                        ? 'bg-[#0D6E6E] text-white'
                        : 'bg-[#EBF5F2] text-[#344B5E]'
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
                    className={`absolute right-0 mt-2 w-[280px] max-w-[calc(100vw-2rem)] rounded-2xl border p-4 shadow-[0_18px_40px_-14px_rgba(15,37,55,0.22)] space-y-4 z-50 ${
                      nightMode
                        ? 'border-[#25415C] bg-[#0B192B] text-[#F1F8FA]'
                        : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#0F2537]'
                    }`}
                  >
                    {/* Account Summary & Linked Patient Selector */}
                    <div
                      className={`border-b pb-3.5 space-y-2.5 ${
                        nightMode ? 'border-[#1E3750]' : 'border-[#EBF5F2]'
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
                                nightMode ? 'text-[#5EEAD4]' : 'text-[#0D6E6E]'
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
                                    nightMode ? 'text-[#8BA6BD]' : 'text-[#5B7083]'
                                  }`}
                                >
                                  {ui.profile.viewingPatient}
                                </label>
                                <select
                                  id="profile-patient-select"
                                  value={activePatientId ?? ''}
                                  onChange={(e) => onSelectPatient(e.target.value)}
                                  className={`w-full min-h-[38px] rounded-xl border px-2.5 py-1 text-xs font-semibold ${
                                    nightMode
                                      ? 'border-[#25415C] bg-[#081320] text-[#F1F8FA]'
                                      : 'border-[#C2D9D3] bg-[#F4FAF8] text-[#0F2537]'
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
                              nightMode ? 'text-[#8BA6BD]' : 'text-[#5B7083]'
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
                          nightMode ? 'text-[#8BA6BD]' : 'text-[#5B7083]'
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
                            : 'border-[#DCEAE6] bg-[#F4FAF8]'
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
                                : 'bg-[#0D6E6E] text-white'
                              : nightMode
                              ? 'text-[#A8C0D4] hover:text-white'
                              : 'text-[#344B5E] hover:text-[#0F2537]'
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
                                : 'bg-[#0D6E6E] text-white'
                              : nightMode
                              ? 'text-[#A8C0D4] hover:text-white'
                              : 'text-[#344B5E] hover:text-[#0F2537]'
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
                          nightMode ? 'text-[#8BA6BD]' : 'text-[#5B7083]'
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
                            : 'border-[#DCEAE6] bg-[#F4FAF8]'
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
                                  : 'bg-[#0D6E6E] text-white'
                                : nightMode
                                ? 'text-[#A8C0D4] hover:text-white'
                                : 'text-[#344B5E] hover:text-[#0F2537]'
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
                        nightMode ? 'border-[#1E3750]' : 'border-[#EBF5F2]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleNav('privacy-controls')}
                        className={`flex w-full min-h-[38px] items-center gap-2 rounded-xl px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                          nightMode
                            ? 'text-[#A8C0D4] hover:bg-[#132942] hover:text-white'
                            : 'text-[#344B5E] hover:bg-[#F4FAF8] hover:text-[#0F2537]'
                        }`}
                      >
                        <ShieldCheck
                          className={`h-4 w-4 shrink-0 ${
                            nightMode ? 'text-[#2DD4BF]' : 'text-[#0D6E6E]'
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
                              : 'bg-[#0D6E6E] text-white hover:bg-[#095555]'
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
                              : 'border-[#C2D9D3] bg-[#FFFFFF] text-[#344B5E] hover:bg-[#F4FAF8] hover:text-[#0F2537]'
                          }`}
                        >
                          <LogOut
                            className={`h-4 w-4 shrink-0 ${
                              nightMode ? 'text-[#2DD4BF]' : 'text-[#5B7083]'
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

        {/* Main Workspace + Optional Right-Side Information Panel */}
        <div className="flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pt-7 lg:px-8 lg:pb-16">
          <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-7 xl:flex-row xl:items-start">
            {/* Main Content Column */}
            <main className="min-w-0 flex-1">
              {/* Universal Language Selector & Read Aloud Bar on Every Page */}
              <PageVoiceBar
                language={language}
                onChangeLanguage={onChangeLanguage}
                contentRef={pageContentRef}
                resetKey={currentPage}
                nightMode={nightMode}
                translatingPage={translatingPage}
              />

              {/* Unacknowledged Caregiver Problem Alert (Coral Urgent Tone) */}
              {authSignedIn && latestAlert && (
                <div
                  role="status"
                  className={`no-print mb-6 rounded-2xl border p-4 sm:p-5 ${
                    nightMode
                      ? 'border-[#7A2F2C] bg-[#241317] text-[#FDECEC]'
                      : 'border-[#F9C9C4] bg-[#FFF2F0] text-[#0F2537]'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <Bell
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          nightMode ? 'text-[#F87168]' : 'text-[#D14338]'
                        }`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-xs font-semibold break-words ${
                            nightMode ? 'text-[#F6B4B1]' : 'text-[#B8352B]'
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
                              nightMode ? 'text-[#D6B8B7]' : 'text-[#5B7083]'
                            }`}
                          >
                            {ui.alertBanner.sourceLine}: &ldquo;{latestAlert.sourceLine}&rdquo;
                          </p>
                        )}
                        {latestAlert.details && (
                          <p
                            className={`text-sm break-words ${
                              nightMode ? 'text-[#F2D5D4]' : 'text-[#344B5E]'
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
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D14338] px-3.5 text-sm font-semibold text-white hover:bg-[#B8352B] whitespace-nowrap transition-colors"
                      >
                        <PhoneCall className="h-4 w-4" aria-hidden="true" />
                        {ui.alertBanner.call108}
                      </a>
                      {currentPage !== 'caregiver' && (
                        <button
                          type="button"
                          onClick={() => handleNav('caregiver')}
                          className={`inline-flex min-h-[42px] items-center rounded-xl border px-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            nightMode
                              ? 'border-[#543235] bg-[#191014] text-[#FDECEC] hover:bg-[#2B191E]'
                              : 'border-[#F9C9C4] bg-[#FFFFFF] text-[#0F2537] hover:bg-[#FFF8F7]'
                          }`}
                        >
                          {ui.alertBanner.viewAlerts}
                        </button>
                      )}
                      {onAcknowledgeAlert && (
                        <button
                          type="button"
                          onClick={() => void onAcknowledgeAlert(latestAlert.id)}
                          className={`inline-flex min-h-[42px] items-center rounded-xl border px-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            nightMode
                              ? 'border-[#543235] bg-[#191014] text-[#FDECEC] hover:bg-[#2B191E]'
                              : 'border-[#F9C9C4] bg-[#FFFFFF] text-[#0F2537] hover:bg-[#FFF8F7]'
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

            {/* Optional Right-Side Information Panel (Desktop xl+) */}
            {rightPanel && rightPanelOpen && !nightMode && (
              <div className="hidden xl:block xl:sticky xl:top-20">
                {rightPanel}
              </div>
            )}
          </div>
        </div>

        {/* Clean Healthcare SaaS Footer */}
        <footer
          className={`border-t pb-20 md:pb-8 ${
            nightMode
              ? 'border-[#1E3750] bg-[#0B192B] text-[#C8DCEB]'
              : 'border-[#DCEAE6] bg-[#FFFFFF]/70 text-[#344B5E]'
          }`}
        >
          <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 space-y-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl space-y-1">
                <p
                  data-no-translate="true"
                  className={`font-display text-sm font-bold ${
                    nightMode ? 'text-[#F1F8FA]' : 'text-[#0F2537]'
                  }`}
                >
                  GharCare
                </p>
                <p className="text-xs sm:text-sm font-medium">{ui.disclaimer}</p>
                <p
                  className={`text-xs ${
                    nightMode ? 'text-[#8BA6BD]' : 'text-[#5B7083]'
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
                  : 'border-[#DCEAE6] text-[#5B7083]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleNav('privacy')}
                className="min-h-[34px] font-medium hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
              >
                {ui.footer.privacyPolicy}
              </button>
              <button
                type="button"
                onClick={() => handleNav('terms')}
                className="min-h-[34px] font-medium hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
              >
                {ui.footer.termsOfService}
              </button>
              <button
                type="button"
                onClick={() => handleNav('refund-policy')}
                className="min-h-[34px] font-medium hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
              >
                {ui.footer.refundPolicy}
              </button>
              <button
                type="button"
                onClick={() => handleNav('cookie-policy')}
                className="min-h-[34px] font-medium hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
              >
                {ui.footer.cookiePolicy}
              </button>
              {onOpenCookieSettings && (
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="min-h-[34px] font-medium hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
                >
                  {ui.footer.cookieSettings}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNav('privacy-controls')}
                className="min-h-[34px] font-medium hover:text-[#0D6E6E] hover:underline whitespace-nowrap cursor-pointer"
              >
                {ui.footer.privacyControls}
              </button>
              <button
                type="button"
                onClick={() => handleNav('grievance')}
                className={`min-h-[34px] font-semibold hover:underline whitespace-nowrap cursor-pointer ${
                  nightMode ? 'text-[#5EEAD4]' : 'text-[#0D6E6E]'
                }`}
              >
                {ui.footer.grievanceOfficer}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation (< md) — 5 spacious touch-friendly thumb tabs */}
      <nav
        aria-label="Mobile navigation"
        className={`no-print fixed bottom-0 left-0 right-0 z-40 border-t md:hidden pb-safe shadow-[0_-4px_20px_-8px_rgba(15,37,55,0.1)] ${
          nightMode
            ? 'border-[#1E3750] bg-[#0B192B]/95 backdrop-blur-md'
            : 'border-[#DCEAE6] bg-[#FFFFFF]/95 backdrop-blur-md'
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
                    ? 'text-[#0D6E6E]'
                    : 'text-[#5B7083] hover:text-[#0F2537]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 h-[2.5px] w-8 rounded-b-full ${
                      nightMode ? 'bg-[#2DD4BF]' : 'bg-[#0D6E6E]'
                    }`}
                  />
                )}
                <Icon
                  className="h-5 w-5 shrink-0"
                  strokeWidth={active ? 2.3 : 1.85}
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
                ? 'text-[#0D6E6E]'
                : 'text-[#5B7083] hover:text-[#0F2537]'
            }`}
          >
            {chatDrawerOpen && (
              <span
                aria-hidden="true"
                className={`absolute top-0 h-[2.5px] w-8 rounded-b-full ${
                  nightMode ? 'bg-[#2DD4BF]' : 'bg-[#0D6E6E]'
                }`}
              />
            )}
            <span className="relative inline-flex">
              <MessageSquareText
                className="h-5 w-5 shrink-0"
                strokeWidth={chatDrawerOpen ? 2.3 : 1.85}
                aria-hidden="true"
              />
              {unreadChatCount > 0 && (
                <span className="absolute -top-1.5 -right-2 inline-flex min-w-[16px] h-4 items-center justify-center rounded-full bg-[#D14338] px-1 font-mono text-[9.5px] font-bold text-white tabular-nums">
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
