import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { Layout } from './components/Layout';
import {
  RedeemInviteForm,
  RoleOnboarding,
  SignInPrompt,
} from './components/AuthPanel';
import { HomePage } from './pages/HomePage';
import { UploadPage } from './pages/UploadPage';
import { CarePlanPage } from './pages/CarePlanPage';
import { FoodGuidePage } from './pages/FoodGuidePage';
import { DrillPage } from './pages/DrillPage';
import { CaregiverPage } from './pages/CaregiverPage';
import { HomeNursePage } from './pages/HomeNursePage';
import { RemindersPage } from './pages/RemindersPage';
import { AboutPage } from './pages/AboutPage';
import { LegalPoliciesPage, type LegalPolicyRoute } from './pages/LegalPoliciesPage';
import { GrievancePage } from './pages/GrievancePage';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { FamilyChatDrawer } from './components/FamilyChatDrawer';
import { PageAutoTranslator } from './components/PageAutoTranslator';
import { PrivacyControlsPanel } from './components/PrivacyControlsPanel';
import { ReminderAlertBanner } from './components/ReminderAlertBanner';
import { ReportProblemModal } from './components/ReportProblemModal';
import { ErrorState, LoadingState } from './components/StatePanels';
import { WorkspaceInfoPanel } from './components/WorkspaceInfoPanel';
import type { WorkspaceAudience } from './components/ui/DesignSystem';
import { SAMPLE_DISCHARGE_SUMMARY } from './data/sampleSummary';
import {
  acknowledgePatientAlert,
  addAskBeforeLeavingItem,
  addPatientContact,
  addPatientNote,
  clarifyAskBeforeLeavingItem,
  createHomeNurseRequest,
  createInviteCode,
  createPatientAlert,
  createUserAccount,
  deletePatientContact,
  deletePatientNote,
  deletePatientSummary,
  deleteUserAccountCascade,
  ensurePatientWorkspace,
  exportUserDataBundle,
  fetchAskBeforeLeavingItems,
  fetchDrillSession,
  fetchHomeNurseRequests,
  fetchLinkedCaregivers,
  fetchLinkedPatientsForCaregiver,
  fetchPatientContacts,
  fetchPatientInvites,
  fetchPatientNotes,
  fetchPatientSummaries,
  fetchPatientSummary,
  fetchPatientWorkspace,
  fetchReminderSchedule,
  fetchUserProfile,
  redeemInviteCode,
  revokeCaregiverAccess,
  revokeInviteCode,
  saveDrillSession,
  saveReminderSchedule,
  saveSummaryToFirestore,
  selectActivePatientSummary,
  subscribePatientAlerts,
  subscribePatientNotes,
  updateHomeNurseRequestStatus,
  updatePatientFields,
  updateSummaryMedications,
  updateUserDisplayName,
  updateUserPrivacySettings,
  type AccountOnboardingCompliance,
} from './utils/firebaseData';
import {
  getEffectiveSupply,
  type MedicationSupplyPatch,
} from './components/MedicationRefillTracker';
import {
  buildConfirmedReminderSchedule,
  DEFAULT_SNOOZE_MINUTES,
  evaluateDueReminders,
  formatTime12h,
  getBrowserNotificationPermission,
  makeOccurrenceKey,
  playNotificationPopSound,
  playReminderChime,
  requestBrowserNotificationPermission,
  toLocalDateIso,
  toLocalHHMM,
  triggerBrowserNotification,
  unlockReminderAudio,
  type BrowserNotifPermission,
  type ScheduledSnooze,
} from './utils/reminders';
import {
  disableClosedTabPush,
  enableClosedTabPush,
  getCurrentPushSubscription,
  isWebPushSupported,
  registerGharCareServiceWorker,
  scheduleClosedTabTestPush,
  sendFamilyChatPushNotification,
  subscribeServiceWorkerMessages,
  syncPushReminderSchedule,
} from './utils/webPush';
import { buildMedicationTimeline } from './utils/medicationTimeline';
import {
  canRunNonEssentialScripts,
  loadCookieConsent,
  saveCookieConsent,
  type CookieConsentPreferences,
} from './utils/privacyConsent';
import { buildDayByDayPlan } from './utils/carePlanDays';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from './utils/storage';
import type { AppLanguage } from './utils/i18n';
import type {
  ActiveReminderAlert,
  AskBeforeLeavingCategory,
  AskBeforeLeavingItem,
  CareAlert,
  CaregiverLinkRecord,
  CaregiverNote,
  DischargeSummary,
  DrillSavedAnswer,
  DrillSessionRecord,
  EmergencyContact,
  HomeNurseCareType,
  HomeNurseLanguage,
  HomeNurseRequestRecord,
  HomeNurseRequestStatus,
  InviteRecord,
  LinkedCaregiverRecord,
  PageId,
  PrivacyRegion,
  ReminderActionStatus,
  ReminderLogEntry,
  ReminderScheduleRecord,
  TextScale,
  UploadSourceType,
  UserProfile,
  UserRole,
} from './types/gharcare';

const VALID_PAGES: PageId[] = [
  'home',
  'upload',
  'care-plan',
  'food-guide',
  'drill',
  'caregiver',
  'home-nurse',
  'reminders',
  'about',
  'privacy',
  'terms',
  'refund-policy',
  'cookie-policy',
  'grievance',
  'privacy-controls',
];

const PATH_ROUTE_PAGES = new Set<PageId>([
  'privacy',
  'terms',
  'refund-policy',
  'cookie-policy',
  'grievance',
  'privacy-controls',
]);

function isLegalPolicyRoute(page: PageId): page is LegalPolicyRoute {
  return (
    page === 'privacy' ||
    page === 'terms' ||
    page === 'refund-policy' ||
    page === 'cookie-policy'
  );
}

function getInitialPage(): PageId {
  const pathname = window.location.pathname
    .replace(/^\/+/, '')
    .replace(/\/+$/, '')
    .toLowerCase() as PageId;
  if (VALID_PAGES.includes(pathname)) {
    return pathname;
  }
  const rawHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (rawHash === 'quiz') return 'drill';
  const hash = rawHash as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(getInitialPage);
  const [drillInitialTab, setDrillInitialTab] = useState<'drill' | 'ask-list'>('drill');
  const [drillTabSeq, setDrillTabSeq] = useState(0);
  const [caregiverInitialTab, setCaregiverInitialTab] = useState<'overview' | 'log' | 'access'>('log');
  const [caregiverTabSeq, setCaregiverTabSeq] = useState(0);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [textScale, setTextScale] = useState<TextScale>('standard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = loadFromStorage<string>('gharcare_theme', 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = loadFromStorage<string>(STORAGE_KEYS.language, 'en');
    return saved === 'te' || saved === 'hi' ? saved : 'en';
  });
  const [translatingPage, setTranslatingPage] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [linkedPatients, setLinkedPatients] = useState<CaregiverLinkRecord[]>([]);
  const [activePatientId, setActivePatientId] = useState<string | null>(null);

  const [summary, setSummary] = useState<DischargeSummary>(() => {
    try {
      const raw = localStorage.getItem('gharcare_refill_supply_v1');
      if (!raw) return SAMPLE_DISCHARGE_SUMMARY;
      const stored = JSON.parse(raw) as Record<string, Record<string, MedicationSupplyPatch>>;
      const overrides = stored[SAMPLE_DISCHARGE_SUMMARY.id];
      if (!overrides) return SAMPLE_DISCHARGE_SUMMARY;
      return {
        ...SAMPLE_DISCHARGE_SUMMARY,
        medications: SAMPLE_DISCHARGE_SUMMARY.medications.map((m) =>
          overrides[m.id] ? { ...m, ...overrides[m.id] } : m
        ),
      };
    } catch {
      return SAMPLE_DISCHARGE_SUMMARY;
    }
  });
  const [savedSummaries, setSavedSummaries] = useState<DischargeSummary[]>([]);
  const [hasConfirmedSummary, setHasConfirmedSummary] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const [checkedShift, setCheckedShift] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<CaregiverNote[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [localRefillContacts, setLocalRefillContacts] = useState<EmergencyContact[]>(() => {
    try {
      const raw = localStorage.getItem('gharcare_local_refill_contacts_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as EmergencyContact[]) : [];
    } catch {
      return [];
    }
  });
  const [doctorQuestions, setDoctorQuestions] = useState<string[]>([]);
  const [askBeforeLeavingItems, setAskBeforeLeavingItems] = useState<AskBeforeLeavingItem[]>([]);
  const [drillSession, setDrillSession] = useState<DrillSessionRecord | null>(null);
  const [homeNurseRequests, setHomeNurseRequests] = useState<HomeNurseRequestRecord[]>([]);
  const [reminderSchedule, setReminderSchedule] = useState<ReminderScheduleRecord | null>(null);
  const [savingReminders, setSavingReminders] = useState(false);
  const [notifPermission, setNotifPermission] = useState<BrowserNotifPermission>(() =>
    getBrowserNotificationPermission()
  );
  const [pushSupported] = useState<boolean>(() => isWebPushSupported());
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [activeReminderAlerts, setActiveReminderAlerts] = useState<ActiveReminderAlert[]>([]);
  const [snoozedReminders, setSnoozedReminders] = useState<ScheduledSnooze[]>([]);
  const [testReminder, setTestReminder] = useState<{
    id: string;
    title: string;
    sourceLine: string;
    scheduledDate: string;
    scheduledTime: string;
    preAtMs: number;
    dueAtMs: number;
    preFired: boolean;
    dueFired: boolean;
  } | null>(null);
  const testReminderRef = useRef(testReminder);
  testReminderRef.current = testReminder;
  const [testReminderCountdownSec, setTestReminderCountdownSec] = useState<number | null>(null);
  const firedReminderKeysRef = useRef<Set<string>>(new Set());
  const seenNoteIdsRef = useRef<Set<string>>(new Set());
  const notesHydratedPatientRef = useRef<string | null>(null);
  const chatDrawerOpenRef = useRef(chatDrawerOpen);
  chatDrawerOpenRef.current = chatDrawerOpen;
  const currentPageRef = useRef(currentPage);
  currentPageRef.current = currentPage;
  const reminderSoundEnabledRef = useRef(true);
  reminderSoundEnabledRef.current = reminderSchedule ? reminderSchedule.soundEnabled : true;
  const [alerts, setAlerts] = useState<CareAlert[]>([]);
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [linkedCaregivers, setLinkedCaregivers] = useState<LinkedCaregiverRecord[]>([]);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
  const [savingSummary, setSavingSummary] = useState(false);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentPreferences>(() =>
    loadCookieConsent()
  );
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [workspaceView, setWorkspaceView] = useState<WorkspaceAudience>(() => {
    try {
      return window.localStorage.getItem('gharcare_workspace_view_v1') === 'hospital-staff'
        ? 'hospital-staff'
        : 'patient-family';
    } catch {
      return 'patient-family';
    }
  });
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('gharcare_right_panel_open_v1') !== 'false';
    } catch {
      return true;
    }
  });

  const handleChangeWorkspaceView = useCallback((view: WorkspaceAudience) => {
    setWorkspaceView(view);
    try {
      window.localStorage.setItem('gharcare_workspace_view_v1', view);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleRightPanel = useCallback(() => {
    setRightPanelOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('gharcare_right_panel_open_v1', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  // Path & hash navigation (supports /privacy, /terms, /refund-policy, /cookie-policy, /grievance, /privacy-controls)
  useEffect(() => {
    const syncRoute = () => setCurrentPage(getInitialPage());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Unlock Web Audio on first user interaction so pop chimes always play cleanly
  useEffect(() => {
    const unlockOnce = () => {
      unlockReminderAudio();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Register Service Worker, inspect existing push subscription, and handle URL/SW notification actions
  useEffect(() => {
    if (pushSupported) {
      void registerGharCareServiceWorker();
      void getCurrentPushSubscription().then((sub) => {
        setPushEnabled(Boolean(sub));
      });
    }

    // Check URL query params when opened directly from a closed-tab notification tap
    const params = new URLSearchParams(window.location.search);
    if (params.get('openChat') === '1') {
      setChatDrawerOpen(true);
      setUnreadChatCount(0);
    } else if (params.get('tab') === 'reminders') {
      setCurrentPage('reminders');
    }
    if (params.has('openChat') || params.has('tab') || params.has('notifAction')) {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState(null, '', cleanUrl || '/');
    }

    const unsubscribeSw = subscribeServiceWorkerMessages({
      onPlayPopSound: (phase) => {
        if (reminderSoundEnabledRef.current) {
          void playNotificationPopSound(phase);
        }
      },
      onNotifAction: (action) => {
        if (action === 'open-chat') {
          setChatDrawerOpen(true);
          setUnreadChatCount(0);
        } else if (action === 'taken' || action === 'snooze') {
          setCurrentPage('reminders');
        }
      },
    });
    return unsubscribeSw;
  }, [pushSupported]);

  // Keep server-side closed-tab push schedule synced whenever confirmed reminders change
  useEffect(() => {
    if (!pushEnabled || !activePatientId || !reminderSchedule || !firebaseUser) return;
    void syncPushReminderSchedule(activePatientId, reminderSchedule);
  }, [pushEnabled, activePatientId, reminderSchedule, firebaseUser]);

  // Enforce non-essential script blocking flag on documentElement for strict consent gating
  useEffect(() => {
    const allowed = canRunNonEssentialScripts(cookieConsent, userProfile);
    document.documentElement.dataset.nonEssentialScripts = allowed ? 'allowed' : 'blocked';
  }, [cookieConsent, userProfile]);

  // Apply text size scale
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove(
      'text-scale-standard',
      'text-scale-large',
      'text-scale-xlarge'
    );
    root.classList.add(`text-scale-${textScale}`);
  }, [textScale]);

  // Apply light/dark theme class and mobile browser theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark-mode', theme === 'dark');
    saveToStorage('gharcare_theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0A1514' : '#0F1D32');
    }
  }, [theme]);

  // Sync HTML lang attribute with active UI language
  useEffect(() => {
    document.documentElement.lang = language === 'te' ? 'te' : language === 'hi' ? 'hi' : 'en';
  }, [language]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadPatientData = useCallback(
    async (
      patientId: string,
      role: UserRole,
      viewerUid?: string,
      viewerName?: string
    ) => {
      setLoadingWorkspace(true);
      setWorkspaceError(null);
      try {
        let workspace = await fetchPatientWorkspace(patientId);
        if (!workspace && role === 'patient' && (viewerUid || auth.currentUser?.uid) === patientId) {
          workspace = await ensurePatientWorkspace(
            patientId,
            viewerName || auth.currentUser?.displayName || 'Patient'
          );
        }

        if (workspace) {
          setTextScale(workspace.textScale);
          const taskMap: Record<string, boolean> = {};
          for (const id of workspace.checkedTaskIds) taskMap[id] = true;
          setCheckedTasks(taskMap);

          const shiftMap: Record<string, boolean> = {};
          for (const id of workspace.checkedShiftIds) shiftMap[id] = true;
          setCheckedShift(shiftMap);

          setDoctorQuestions(workspace.doctorQuestions);
        }

        const loadedSummary = await fetchPatientSummary(
          patientId,
          workspace?.activeSummaryId || undefined
        );
        setHasConfirmedSummary(Boolean(loadedSummary));
        setSummary(loadedSummary || SAMPLE_DISCHARGE_SUMMARY);

        const activeViewer = viewerUid || auth.currentUser?.uid || '';
        const [
          summariesRes,
          notesRes,
          contactsRes,
          askRes,
          drillRes,
          nurseReqRes,
          reminderRes,
          invitesRes,
          caregiversRes,
        ] = await Promise.allSettled([
          fetchPatientSummaries(patientId, 25),
          fetchPatientNotes(patientId),
          fetchPatientContacts(patientId),
          fetchAskBeforeLeavingItems(patientId),
          loadedSummary && activeViewer
            ? fetchDrillSession(patientId, activeViewer, loadedSummary.id)
            : Promise.resolve(null),
          fetchHomeNurseRequests(patientId),
          loadedSummary
            ? fetchReminderSchedule(patientId, loadedSummary.id)
            : Promise.resolve(null),
          role === 'patient' ? fetchPatientInvites(patientId) : Promise.resolve([]),
          role === 'patient' ? fetchLinkedCaregivers(patientId) : Promise.resolve([]),
        ]);

        if (summariesRes.status === 'fulfilled') {
          setSavedSummaries(summariesRes.value);
        } else {
          console.warn('Could not load summary library:', summariesRes.reason);
          setSavedSummaries(loadedSummary ? [loadedSummary] : []);
        }

        if (notesRes.status === 'fulfilled') {
          setNotes(notesRes.value);
        } else {
          console.warn('Could not load care notes:', notesRes.reason);
          setNotes([]);
        }

        if (contactsRes.status === 'fulfilled') {
          setContacts(contactsRes.value);
        } else {
          console.warn('Could not load contacts:', contactsRes.reason);
          setContacts([]);
        }

        if (askRes.status === 'fulfilled') {
          setAskBeforeLeavingItems(askRes.value);
        } else {
          console.warn('Could not load Ask Before You Leave list:', askRes.reason);
          setAskBeforeLeavingItems([]);
        }

        if (drillRes.status === 'fulfilled') {
          setDrillSession(drillRes.value);
        } else {
          console.warn('Could not load saved 2 AM Drill session:', drillRes.reason);
          setDrillSession(null);
        }

        if (nurseReqRes.status === 'fulfilled') {
          setHomeNurseRequests(nurseReqRes.value);
        } else {
          console.warn('Could not load home nurse requests:', nurseReqRes.reason);
          setHomeNurseRequests([]);
        }

        if (loadedSummary) {
          const savedRem = reminderRes.status === 'fulfilled' ? reminderRes.value : null;
          setReminderSchedule(
            buildConfirmedReminderSchedule(loadedSummary, patientId, activeViewer, savedRem)
          );
        } else {
          setReminderSchedule(null);
        }

        if (role === 'patient') {
          if (invitesRes.status === 'fulfilled') {
            setInvites(invitesRes.value);
          } else {
            console.warn('Could not load invites:', invitesRes.reason);
            setInvites([]);
          }
          if (caregiversRes.status === 'fulfilled') {
            setLinkedCaregivers(caregiversRes.value);
          } else {
            console.warn('Could not load linked caregivers:', caregiversRes.reason);
            setLinkedCaregivers([]);
          }
        }
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        console.error('loadPatientData error:', raw);
        if (/permission-denied|missing or insufficient permissions/i.test(raw)) {
          setWorkspaceError(
            'You do not have permission to view this care plan. Please check that your account is linked or sign in again.'
          );
        } else if (/resource-exhausted|quota/i.test(raw)) {
          setWorkspaceError(
            'Database request limit reached right now. Please wait a moment and try again.'
          );
        } else {
          setWorkspaceError(
            'Could not load this care plan right now. Please check your connection and try again.'
          );
        }
      } finally {
        setLoadingWorkspace(false);
      }
    },
    []
  );

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setUserProfile(null);
        setLinkedPatients([]);
        setActivePatientId(null);
        setHasConfirmedSummary(false);
        setSummary(SAMPLE_DISCHARGE_SUMMARY);
        setSavedSummaries([]);
        setCheckedTasks({});
        setCheckedShift({});
        setNotes([]);
        setContacts([]);
        setDoctorQuestions([]);
        setAskBeforeLeavingItems([]);
        setDrillSession(null);
        setHomeNurseRequests([]);
        setReminderSchedule(null);
        setActiveReminderAlerts([]);
        setSnoozedReminders([]);
        setTestReminder(null);
        setTestReminderCountdownSec(null);
        firedReminderKeysRef.current.clear();
        setAlerts([]);
        setAlertsError(null);
        setWorkspaceError(null);
        setActionError(null);
        setReportModalOpen(false);
        setInvites([]);
        setLinkedCaregivers([]);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await fetchUserProfile(user.uid);
        setUserProfile(profile);

        if (profile?.role === 'patient') {
          setActivePatientId(user.uid);
          setLinkedPatients([]);
          await loadPatientData(user.uid, 'patient', user.uid, profile.displayName);
        } else if (profile?.role === 'caregiver') {
          const links = await fetchLinkedPatientsForCaregiver(user.uid);
          setLinkedPatients(links);
          if (links.length > 0) {
            setActivePatientId(links[0].patientId);
            await loadPatientData(links[0].patientId, 'caregiver', user.uid, profile.displayName);
          } else {
            setActivePatientId(null);
          }
        }
      } catch {
        setAuthError('Could not load your account right now. Please try refreshing.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadPatientData]);

  // Real-time in-app alerts listener for the active patient
  useEffect(() => {
    if (!authReady || !firebaseUser || !activePatientId) {
      setAlerts([]);
      setAlertsError(null);
      return;
    }
    setAlertsError(null);
    const unsubscribe = subscribePatientAlerts(
      activePatientId,
      (nextAlerts) => {
        setAlertsError(null);
        setAlerts(nextAlerts);
      },
      (message) => {
        setAlertsError(message);
      }
    );
    return unsubscribe;
  }, [authReady, firebaseUser, activePatientId]);

  // Real-time family care chat journal & shift handovers listener for the active patient
  useEffect(() => {
    if (!authReady || !firebaseUser || !activePatientId) {
      setNotesError(null);
      seenNoteIdsRef.current.clear();
      notesHydratedPatientRef.current = null;
      setUnreadChatCount(0);
      return;
    }
    setNotesError(null);
    const currentUid = firebaseUser.uid;
    const unsubscribe = subscribePatientNotes(
      activePatientId,
      (nextNotes) => {
        setNotesError(null);
        setNotes(nextNotes);

        if (notesHydratedPatientRef.current !== activePatientId) {
          seenNoteIdsRef.current = new Set(nextNotes.map((n) => n.id));
          notesHydratedPatientRef.current = activePatientId;
          return;
        }

        const freshIncoming = nextNotes.filter(
          (n) => !seenNoteIdsRef.current.has(n.id) && n.authorId && n.authorId !== currentUid
        );
        for (const n of nextNotes) {
          seenNoteIdsRef.current.add(n.id);
        }

        if (freshIncoming.length > 0) {
          const newest = freshIncoming[0];
          const chatVisible =
            chatDrawerOpenRef.current || currentPageRef.current === 'caregiver';
          if (!chatVisible) {
            setUnreadChatCount((prev) => prev + freshIncoming.length);
          }
          if (reminderSoundEnabledRef.current) {
            void playNotificationPopSound('chat');
          }
          if (document.hidden) {
            triggerBrowserNotification(
              newest.entryType === 'shift-handover' || newest.category === 'Shift Handover'
                ? `Shift Handover · ${newest.author}`
                : `Family Care Chat · ${newest.author}`,
              newest.text.slice(0, 160),
              `gharcare-chat-${newest.id}`,
              { type: 'chat', url: '/?openChat=1' }
            );
          }
        }
      },
      (message) => {
        setNotesError(message);
      }
    );
    return unsubscribe;
  }, [authReady, firebaseUser, activePatientId]);

  // Live Medicine & Follow-Up Reminder Engine (runs while app is open)
  const hasTestReminder = Boolean(testReminder);
  useEffect(() => {
    const hasActiveSchedule = Boolean(
      authReady && firebaseUser && hasConfirmedSummary && reminderSchedule
    );
    if (!hasActiveSchedule && !hasTestReminder) {
      return;
    }

    const pushAlerts = (incoming: ActiveReminderAlert[], soundOn: boolean) => {
      if (incoming.length === 0) return;
      for (const alert of incoming) {
        firedReminderKeysRef.current.add(alert.alertKey);
        if (soundOn) {
          playReminderChime(alert.phase);
        }
        triggerBrowserNotification(alert.title, alert.subtitle, alert.alertKey, {
          type: 'reminder',
          occurrenceKey: alert.occurrenceKey,
          url: '/?tab=reminders',
        });
      }
      setActiveReminderAlerts((prev) => {
        const next = [...prev];
        for (const alert of incoming) {
          const idx = next.findIndex((item) => item.occurrenceKey === alert.occurrenceKey);
          if (idx >= 0) {
            next[idx] = alert;
          } else {
            next.unshift(alert);
          }
        }
        return next.slice(0, 6);
      });
    };

    const tick = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const soundOn = reminderSchedule ? reminderSchedule.soundEnabled : true;
      const activeTest = testReminderRef.current;

      if (activeTest) {
        const remainingSec = Math.max(0, Math.ceil((activeTest.dueAtMs - nowMs) / 1000));
        setTestReminderCountdownSec(remainingSec);

        if (!activeTest.preFired && nowMs >= activeTest.preAtMs && nowMs < activeTest.dueAtMs) {
          const preAlert: ActiveReminderAlert = {
            alertKey: `${activeTest.id}__pre`,
            occurrenceKey: activeTest.id,
            itemId: activeTest.id,
            itemType: 'test',
            phase: 'pre',
            title: `Test Reminder: ${activeTest.title}`,
            subtitle: `Pre-reminder demo (15s before the 1-minute exact time · mimics your ${reminderSchedule?.defaultPreReminderMinutes ?? 10} min pre-reminder)`,
            sourceLine: activeTest.sourceLine,
            scheduledDate: activeTest.scheduledDate,
            scheduledTime: activeTest.scheduledTime,
            preReminderMinutes: reminderSchedule?.defaultPreReminderMinutes ?? 10,
            triggeredAtMs: nowMs,
          };
          const updatedTest = { ...activeTest, preFired: true };
          testReminderRef.current = updatedTest;
          setTestReminder(updatedTest);
          pushAlerts([preAlert], soundOn);
        } else if (!activeTest.dueFired && nowMs >= activeTest.dueAtMs) {
          const dueAlert: ActiveReminderAlert = {
            alertKey: `${activeTest.id}__due`,
            occurrenceKey: activeTest.id,
            itemId: activeTest.id,
            itemType: 'test',
            phase: 'due',
            title: `Test Reminder: ${activeTest.title}`,
            subtitle: `Exact time reached (${formatTime12h(activeTest.scheduledTime)}) · Tap Taken, Snooze, or Skipped`,
            sourceLine: activeTest.sourceLine,
            scheduledDate: activeTest.scheduledDate,
            scheduledTime: activeTest.scheduledTime,
            preReminderMinutes: reminderSchedule?.defaultPreReminderMinutes ?? 10,
            triggeredAtMs: nowMs,
          };
          testReminderRef.current = null;
          setTestReminder(null);
          setTestReminderCountdownSec(null);
          pushAlerts([dueAlert], soundOn);
        }
      }

      if (hasActiveSchedule && reminderSchedule) {
        const due = evaluateDueReminders(
          reminderSchedule,
          now,
          firedReminderKeysRef.current,
          snoozedReminders
        );
        if (due.length > 0) {
          pushAlerts(due, soundOn);
          const firedSnoozeKeys = new Set(
            due.filter((d) => d.phase === 'snoozed').map((d) => d.alertKey)
          );
          if (firedSnoozeKeys.size > 0) {
            setSnoozedReminders((prev) =>
              prev.filter((s) => !firedSnoozeKeys.has(s.alertKey))
            );
          }
        }
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [authReady, firebaseUser, hasConfirmedSummary, reminderSchedule, snoozedReminders, hasTestReminder]);

  const navigate = (page: PageId) => {
    setActionError(null);
    if (page === 'drill') {
      setDrillInitialTab('drill');
      setDrillTabSeq((n) => n + 1);
    }
    if (page === 'caregiver') {
      setUnreadChatCount(0);
    }
    setCurrentPage(page);
    if (PATH_ROUTE_PAGES.has(page)) {
      const targetPath = `/${page}`;
      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState(null, '', targetPath);
      }
    } else {
      const targetUrl = page === 'home' ? '/' : `/#${page}`;
      if (window.location.pathname !== '/' || window.location.hash !== (page === 'home' ? '' : `#${page}`)) {
        window.history.pushState(null, '', targetUrl);
      }
    }
  };

  const openAskBeforeLeaving = () => {
    setActionError(null);
    setDrillInitialTab('ask-list');
    setDrillTabSeq((n) => n + 1);
    setCurrentPage('drill');
    if (window.location.pathname !== '/' || window.location.hash !== '#drill') {
      window.history.pushState(null, '', '/#drill');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openFamilyJournal = () => {
    setActionError(null);
    setCaregiverInitialTab('log');
    setCaregiverTabSeq((n) => n + 1);
    setUnreadChatCount(0);
    setCurrentPage('caregiver');
    if (window.location.pathname !== '/' || window.location.hash !== '#caregiver') {
      window.history.pushState(null, '', '/#caregiver');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenChatDrawer = () => {
    setChatDrawerOpen(true);
    setUnreadChatCount(0);
  };

  const handleSaveCookieConsent = (next: { analytics: boolean; personalization: boolean }) => {
    const isConsentLocked = Boolean(
      userProfile?.isMinor || userProfile?.consentAccepted === false
    );
    const nextAnalytics = isConsentLocked ? false : next.analytics;
    const nextPersonalization = isConsentLocked ? false : next.personalization;
    const saved = saveCookieConsent({
      decisionMade: true,
      analytics: nextAnalytics,
      personalization: nextPersonalization,
    });
    setCookieConsent(saved);

    if (userProfile && !isConsentLocked && userProfile.analyticsConsent !== nextAnalytics) {
      void updateUserPrivacySettings(userProfile, {
        analyticsConsent: nextAnalytics,
      })
        .then((updated) => setUserProfile(updated))
        .catch(() => {
          // Local cookie preference already persisted
        });
    }
  };

  const handleUpdatePrivacy = async (updates: {
    region?: PrivacyRegion;
    consentAccepted?: boolean;
    analyticsConsent?: boolean;
  }) => {
    if (!userProfile) return;
    const updated = await updateUserPrivacySettings(userProfile, updates);
    setUserProfile(updated);
    if (updated.trackingDisabled || updated.consentAccepted === false || updated.isMinor) {
      const locked = saveCookieConsent({
        decisionMade: true,
        analytics: false,
        personalization: false,
      });
      setCookieConsent(locked);
    }
  };

  const handleExportUserData = async () => {
    if (!userProfile) return;
    const bundle = await exportUserDataBundle(userProfile);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `gharcare-data-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    if (!userProfile || !firebaseUser) return;
    await deleteUserAccountCascade(userProfile, firebaseUser);
    setUserProfile(null);
    setFirebaseUser(null);
    setActivePatientId(null);
    setLinkedPatients([]);
    setCookieConsent(loadCookieConsent());
    navigate('home');
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before finishing. Click Sign in with Google to try again.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Your browser blocked the Google sign-in pop-up. Please allow pop-ups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('This preview domain is not authorized for Google Sign-In yet. Please open the app from its authorized URL.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Network error during sign-in. Please check your internet connection and try again.');
      } else {
        setAuthError('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setActionError(null);
    try {
      await signOut(auth);
      navigate('home');
    } catch {
      setActionError('Could not sign out right now. Please try again.');
    }
  };

  const handleSelectRole = async (
    role: UserRole,
    displayName: string,
    compliance: AccountOnboardingCompliance
  ) => {
    if (!firebaseUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const profile = await createUserAccount(firebaseUser, role, displayName, compliance);
      setUserProfile(profile);
      if (profile.isMinor) {
        const locked = saveCookieConsent({
          decisionMade: true,
          analytics: false,
          personalization: false,
        });
        setCookieConsent(locked);
      }
      if (role === 'patient') {
        setActivePatientId(profile.uid);
        await loadPatientData(profile.uid, 'patient', profile.uid, profile.displayName);
      } else {
        setActivePatientId(null);
        setLinkedPatients([]);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not create your profile. Please verify your email is verified and try again.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSelectPatient = async (patientId: string) => {
    if (!userProfile) return;
    setActionError(null);
    setActivePatientId(patientId);
    await loadPatientData(patientId, userProfile.role, userProfile.uid, userProfile.displayName);
  };

  const handleChangeTextScale = async (scale: TextScale) => {
    const previous = textScale;
    setActionError(null);
    setTextScale(scale);
    if (userProfile?.role === 'patient' && activePatientId === userProfile.uid) {
      try {
        await updatePatientFields(activePatientId, { textScale: scale });
      } catch {
        setTextScale(previous);
        setActionError('Could not save your text size preference right now. Please try again.');
      }
    }
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    saveToStorage(STORAGE_KEYS.language, nextLang);
  };

  const handleApplySummary = async (
    nextSummary: DischargeSummary,
    sourceType: UploadSourceType,
    meta: {
      fileName?: string;
      fileSizeBytes?: number;
      mimeType?: string;
      imagePreviewDataUrl?: string;
    }
  ) => {
    if (!activePatientId || !userProfile) return;
    setSavingSummary(true);
    try {
      const saved = await saveSummaryToFirestore(
        activePatientId,
        userProfile.uid,
        nextSummary,
        sourceType,
        meta
      );
      setHasConfirmedSummary(true);
      setSummary(saved);
      setSavedSummaries((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      setCheckedTasks({});
      setCheckedShift({});
      setDrillSession(null);
      setReminderSchedule(
        buildConfirmedReminderSchedule(saved, activePatientId, userProfile.uid, null)
      );
      setActiveReminderAlerts([]);
      setSnoozedReminders([]);
      firedReminderKeysRef.current.clear();
    } finally {
      setSavingSummary(false);
    }
  };

  const handleSelectSavedSummary = async (summaryId: string) => {
    if (!activePatientId || !userProfile) return;
    const chosen = savedSummaries.find((s) => s.id === summaryId);
    if (!chosen) return;
    await selectActivePatientSummary(activePatientId, summaryId);
    setSummary(chosen);
    setHasConfirmedSummary(true);
    const savedRem = await fetchReminderSchedule(activePatientId, chosen.id).catch(() => null);
    setReminderSchedule(
      buildConfirmedReminderSchedule(chosen, activePatientId, userProfile.uid, savedRem)
    );
    const savedDrill = await fetchDrillSession(activePatientId, userProfile.uid, chosen.id).catch(
      () => null
    );
    setDrillSession(savedDrill);
    setActiveReminderAlerts([]);
    setSnoozedReminders([]);
    firedReminderKeysRef.current.clear();
  };

  const handleDeleteSavedSummary = async (summaryId: string) => {
    if (!activePatientId || !userProfile || userProfile.role !== 'patient') return;
    if (summaryId === summary.id) return;
    await deletePatientSummary(activePatientId, summaryId);
    setSavedSummaries((prev) => prev.filter((item) => item.id !== summaryId));
  };

  const handleUpdateDisplayName = async (nextName: string) => {
    if (!userProfile) return;
    const updated = await updateUserDisplayName(userProfile.uid, userProfile.role, nextName);
    setUserProfile((prev) => (prev ? { ...prev, displayName: updated } : prev));
  };

  const handleLoadSample = async () => {
    if (!activePatientId || !userProfile) {
      setSummary(SAMPLE_DISCHARGE_SUMMARY);
      return;
    }
    await handleApplySummary(SAMPLE_DISCHARGE_SUMMARY, 'sample', {
      fileName: 'sample_ramesh_patel_discharge.txt',
      fileSizeBytes: new Blob([SAMPLE_DISCHARGE_SUMMARY.rawText]).size,
      mimeType: 'text/plain',
      imagePreviewDataUrl: '',
    });
  };

  const handleToggleTask = async (taskId: string) => {
    const previous = checkedTasks;
    const willBeChecked = !checkedTasks[taskId];
    const nextMap = { ...checkedTasks, [taskId]: willBeChecked };
    setActionError(null);
    setCheckedTasks(nextMap);

    // Sync Slide Pill / Today's Timeline dose confirmation with Reminders dailyLogs so no duplicate alert fires
    if (willBeChecked && reminderSchedule && activePatientId && userProfile) {
      const todayIso = toLocalDateIso(new Date());
      const timelineRows = buildMedicationTimeline(summary.medications, 1, 8);
      for (const rem of reminderSchedule.medicineReminders) {
        if (!rem.enabled) continue;
        const row = timelineRows.find((r) => r.medication.id === rem.medicationId);
        let matchedTime: string | null = null;
        rem.times.forEach((timeStr, idx) => {
          const fallbackDose = row?.doses[idx] ?? row?.doses[0];
          const key = fallbackDose
            ? fallbackDose.checklistKey
            : `d1__${rem.medicationId}_t${idx}`;
          if (key === taskId) {
            matchedTime = timeStr;
          }
        });
        if (matchedTime) {
          const occKey = makeOccurrenceKey('medicine', rem.id, todayIso, matchedTime);
          const alreadyLogged = reminderSchedule.dailyLogs.some(
            (l) => l.occurrenceKey === occKey && l.status === 'taken'
          );
          if (!alreadyLogged) {
            const logEntry: ReminderLogEntry = {
              occurrenceKey: occKey,
              itemId: rem.id,
              itemType: 'medicine',
              title: `${rem.medicineName}${rem.dose ? ` (${rem.dose})` : ''}`,
              scheduledDate: todayIso,
              scheduledTime: matchedTime,
              phase: 'due',
              status: 'taken',
              actedAtIso: new Date().toISOString(),
            };
            const updatedSchedule: ReminderScheduleRecord = {
              ...reminderSchedule,
              dailyLogs: [logEntry, ...reminderSchedule.dailyLogs].slice(0, 120),
            };
            setReminderSchedule(updatedSchedule);
            setActiveReminderAlerts((prev) =>
              prev.filter((item) => item.occurrenceKey !== occKey)
            );
            void saveReminderSchedule(activePatientId, userProfile.uid, updatedSchedule).catch(
              () => {}
            );
          }
          break;
        }
      }
    }

    if (activePatientId) {
      try {
        const ids = Object.keys(nextMap).filter((k) => nextMap[k]).slice(0, 200);
        await updatePatientFields(activePatientId, { checkedTaskIds: ids });
      } catch {
        setCheckedTasks(previous);
        setActionError('Could not save that checklist update. Please check your connection and try again.');
      }
    }
  };

  const handleResetDayTasks = async (dayKeys: string[]) => {
    const previous = checkedTasks;
    const removeSet = new Set(dayKeys);
    const nextMap: Record<string, boolean> = {};
    for (const key of Object.keys(checkedTasks)) {
      if (checkedTasks[key] && !removeSet.has(key)) {
        nextMap[key] = true;
      }
    }
    setActionError(null);
    setCheckedTasks(nextMap);
    if (activePatientId) {
      try {
        const ids = Object.keys(nextMap).slice(0, 200);
        await updatePatientFields(activePatientId, { checkedTaskIds: ids });
      } catch {
        setCheckedTasks(previous);
        setActionError('Could not reset those checklist items right now. Please try again.');
      }
    }
  };

  const handleResetTasks = async () => {
    const previous = checkedTasks;
    setActionError(null);
    setCheckedTasks({});
    if (activePatientId) {
      try {
        await updatePatientFields(activePatientId, { checkedTaskIds: [] });
      } catch {
        setCheckedTasks(previous);
        setActionError('Could not reset the checklist right now. Please try again.');
      }
    }
  };

  const handleToggleShift = async (id: string) => {
    const previous = checkedShift;
    const nextMap = { ...checkedShift, [id]: !checkedShift[id] };
    setActionError(null);
    setCheckedShift(nextMap);
    if (activePatientId) {
      try {
        const ids = Object.keys(nextMap).filter((k) => nextMap[k]).slice(0, 50);
        await updatePatientFields(activePatientId, { checkedShiftIds: ids });
      } catch {
        setCheckedShift(previous);
        setActionError('Could not save that shift step right now. Please try again.');
      }
    }
  };

  const handleAddDoctorQuestion = async (q: string) => {
    const cleaned = q.trim().slice(0, 240);
    if (!cleaned) return;
    if (doctorQuestions.some((item) => item.trim().toLowerCase() === cleaned.toLowerCase())) {
      return;
    }
    const previous = doctorQuestions;
    const next = [...doctorQuestions, cleaned].slice(0, 30);
    setActionError(null);
    setDoctorQuestions(next);
    if (activePatientId) {
      try {
        await updatePatientFields(activePatientId, { doctorQuestions: next });
      } catch {
        setDoctorQuestions(previous);
        setActionError('Could not save that doctor question right now. Please try again.');
      }
    }
  };

  const handleRemoveDoctorQuestion = async (index: number) => {
    const previous = doctorQuestions;
    const next = doctorQuestions.filter((_, idx) => idx !== index);
    setActionError(null);
    setDoctorQuestions(next);
    if (activePatientId) {
      try {
        await updatePatientFields(activePatientId, { doctorQuestions: next });
      } catch {
        setDoctorQuestions(previous);
        setActionError('Could not remove that doctor question right now. Please try again.');
      }
    }
  };

  const handleAddNote = async (
    entry: Omit<CaregiverNote, 'id' | 'timestamp' | 'authorId' | 'createdAtMs'>
  ) => {
    if (!activePatientId || !userProfile) return;
    const saved = await addPatientNote(activePatientId, userProfile.uid, entry);
    seenNoteIdsRef.current.add(saved.id);
    setNotes((prev) => (prev.some((n) => n.id === saved.id) ? prev : [saved, ...prev]));
    // Notify other linked family devices with a closed-tab pop push notification
    void sendFamilyChatPushNotification(
      activePatientId,
      saved.author,
      saved.category,
      saved.text,
      saved.entryType === 'shift-handover' || saved.category === 'Shift Handover'
    );
  };

  const handleQuickAddHomeNote = async (text: string) => {
    if (!activePatientId || !userProfile) return;
    await handleAddNote({
      author: userProfile.displayName,
      authorRole: userProfile.role,
      entryType: 'care-note',
      category: 'Medicine',
      text,
    });
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!activePatientId) return;
    await deletePatientNote(activePatientId, noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleAddContact = async (entry: Omit<EmergencyContact, 'id' | 'createdBy'>) => {
    if (!activePatientId || !userProfile) return;
    const saved = await addPatientContact(activePatientId, userProfile.uid, entry);
    setContacts((prev) => [...prev, saved]);
  };

  const effectiveContacts = useMemo(() => {
    const combined = [...contacts, ...localRefillContacts];
    if (combined.length > 0) return combined;
    return summary.contacts.length > 0
      ? summary.contacts
      : SAMPLE_DISCHARGE_SUMMARY.contacts;
  }, [contacts, localRefillContacts, summary.contacts]);

  const handleAddRefillContact = async (entry: Omit<EmergencyContact, 'id' | 'createdBy'>) => {
    if (activePatientId && userProfile) {
      await handleAddContact(entry);
      return;
    }
    const created: EmergencyContact = {
      id: `local-contact-${Date.now()}`,
      name: entry.name.trim().slice(0, 120),
      role: entry.role.trim().slice(0, 120) || 'Local Pharmacy',
      phone: entry.phone.trim().slice(0, 40),
      notes: (entry.notes ?? '').trim().slice(0, 200),
    };
    setLocalRefillContacts((prev) => {
      const next = [...prev, created];
      try {
        localStorage.setItem('gharcare_local_refill_contacts_v1', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleUpdateMedicationSupply = async (
    medicationId: string,
    patch: MedicationSupplyPatch
  ) => {
    const nextMedications = summary.medications.map((med) =>
      med.id === medicationId ? { ...med, ...patch } : med
    );
    setSummary((prev) => ({
      ...prev,
      medications: prev.medications.map((med) =>
        med.id === medicationId ? { ...med, ...patch } : med
      ),
    }));
    try {
      const raw = localStorage.getItem('gharcare_refill_supply_v1');
      const stored = raw
        ? (JSON.parse(raw) as Record<string, Record<string, MedicationSupplyPatch>>)
        : {};
      const bySummary = stored[summary.id] ?? {};
      bySummary[medicationId] = {
        ...(bySummary[medicationId] ?? {}),
        ...patch,
      };
      stored[summary.id] = bySummary;
      localStorage.setItem('gharcare_refill_supply_v1', JSON.stringify(stored));
    } catch {
      // Ignore storage errors
    }
    if (activePatientId && hasConfirmedSummary) {
      try {
        await updateSummaryMedications(activePatientId, summary.id, nextMedications);
      } catch {
        // Non-fatal: local state & cache remain intact
      }
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!activePatientId) return;
    await deletePatientContact(activePatientId, contactId);
    setContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const handleCreateAlert = async (entry: {
    reportedItem: string;
    sourceLine: string;
    details: string;
  }) => {
    if (!activePatientId || !userProfile) return;
    await createPatientAlert(
      activePatientId,
      userProfile.uid,
      userProfile.displayName,
      entry
    );
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    if (!activePatientId || !userProfile) return;
    setActionError(null);
    try {
      await acknowledgePatientAlert(activePatientId, alertId, userProfile.uid);
    } catch {
      setActionError('Could not mark that alert as seen right now. Please try again.');
    }
  };

  const handleAddAskBeforeLeaving = async (entry: {
    summaryId: string;
    category: AskBeforeLeavingCategory;
    question: string;
    sourceLine: string;
  }) => {
    if (!activePatientId || !userProfile) return;
    const cleanQ = entry.question.trim();
    if (!cleanQ) return;
    const exists = askBeforeLeavingItems.some(
      (item) =>
        item.summaryId === entry.summaryId &&
        item.question.trim().toLowerCase() === cleanQ.toLowerCase()
    );
    if (exists) return;
    const saved = await addAskBeforeLeavingItem(
      activePatientId,
      userProfile.uid,
      userProfile.displayName,
      { ...entry, question: cleanQ }
    );
    setAskBeforeLeavingItems((prev) => {
      if (
        prev.some(
          (item) =>
            item.summaryId === saved.summaryId &&
            item.question.trim().toLowerCase() === saved.question.trim().toLowerCase()
        )
      ) {
        return prev;
      }
      return [saved, ...prev];
    });
  };

  const handleClarifyAskBeforeLeaving = async (
    itemId: string,
    clarifiedNote: string
  ) => {
    if (!activePatientId || !userProfile) return;
    await clarifyAskBeforeLeavingItem(
      activePatientId,
      itemId,
      userProfile.uid,
      userProfile.displayName,
      clarifiedNote
    );
    setAskBeforeLeavingItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status: 'clarified',
              clarifiedNote: clarifiedNote.trim().slice(0, 400),
              clarifiedBy: userProfile.uid,
              clarifiedByName: userProfile.displayName,
              clarifiedAtMs: Date.now(),
            }
          : item
      )
    );
  };

  const handleSaveDrillSession = async (payload: {
    language: AppLanguage;
    currentIndex: number;
    finished: boolean;
    answers: DrillSavedAnswer[];
  }) => {
    if (!activePatientId || !userProfile || !hasConfirmedSummary) return;
    try {
      const saved = await saveDrillSession(
        activePatientId,
        userProfile.uid,
        summary.id,
        payload
      );
      setDrillSession(saved);
    } catch {
      setActionError('Could not save your 2 AM Drill progress right now. Your answers stay visible on this screen.');
    }
  };

  const handleCreateHomeNurseRequest = async (payload: {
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
  }) => {
    if (!activePatientId || !userProfile) return;
    const created = await createHomeNurseRequest(
      activePatientId,
      userProfile.uid,
      userProfile.displayName,
      payload
    );
    setHomeNurseRequests((prev) => [created, ...prev]);
  };

  const handleUpdateHomeNurseRequestStatus = async (
    requestId: string,
    status: HomeNurseRequestStatus
  ) => {
    if (!activePatientId) return;
    await updateHomeNurseRequestStatus(activePatientId, requestId, status);
    setHomeNurseRequests((prev) =>
      prev.map((item) =>
        item.id === requestId
          ? { ...item, status, updatedAtMs: Date.now() }
          : item
      )
    );
  };

  const handleRequestNotifPermission = async () => {
    const result = await requestBrowserNotificationPermission();
    setNotifPermission(result);
  };

  const handleEnablePush = async () => {
    if (!activePatientId) {
      setPushError('Sign in and select a patient workspace first to enable closed-tab alerts.');
      return;
    }
    setPushBusy(true);
    setPushError(null);
    unlockReminderAudio();
    try {
      const res = await enableClosedTabPush(activePatientId, reminderSchedule);
      setNotifPermission(getBrowserNotificationPermission());
      if (res.enabled) {
        setPushEnabled(true);
        void playNotificationPopSound('pop');
      } else {
        setPushEnabled(false);
        setPushError(res.error || 'Could not enable closed-tab alerts right now.');
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushBusy(true);
    setPushError(null);
    try {
      await disableClosedTabPush();
      setPushEnabled(false);
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendInstantPopTest = async () => {
    if (!activePatientId || !pushEnabled) return;
    const firstMed = reminderSchedule?.medicineReminders[0];
    const title = firstMed ? firstMed.medicineName : 'GharCare Reminder';
    await scheduleClosedTabTestPush(activePatientId, title, firstMed?.sourceLine || '', true);
  };

  const handleSaveReminderSchedule = async (nextSchedule: ReminderScheduleRecord) => {
    if (!activePatientId || !userProfile) return;
    setSavingReminders(true);
    try {
      const saved = await saveReminderSchedule(
        activePatientId,
        userProfile.uid,
        nextSchedule
      );
      setReminderSchedule(saved);
    } finally {
      setSavingReminders(false);
    }
  };

  const handleStartTestReminder = () => {
    unlockReminderAudio();
    const nowMs = Date.now();
    const dueDate = new Date(nowMs + 60_000);
    const firstConfirmedMed = reminderSchedule?.medicineReminders[0];
    const title = firstConfirmedMed
      ? `${firstConfirmedMed.medicineName}${firstConfirmedMed.dose ? ` (${firstConfirmedMed.dose})` : ''}`
      : 'Confirmed Care Plan Check';
    const sourceLine = firstConfirmedMed?.sourceLine || '';
    const testId = `test_rem_${nowMs}`;

    const nextTest = {
      id: testId,
      title,
      sourceLine,
      scheduledDate: toLocalDateIso(dueDate),
      scheduledTime: toLocalHHMM(dueDate),
      preAtMs: nowMs + 45_000,
      dueAtMs: nowMs + 60_000,
      preFired: false,
      dueFired: false,
    };
    testReminderRef.current = nextTest;
    setTestReminder(nextTest);
    setTestReminderCountdownSec(60);

    // Also schedule real server-side closed-tab Web Push notifications if enabled
    if (pushEnabled && activePatientId) {
      void scheduleClosedTabTestPush(activePatientId, title, sourceLine, false);
    }
  };

  const handleCancelTestReminder = () => {
    testReminderRef.current = null;
    setTestReminder(null);
    setTestReminderCountdownSec(null);
  };

  const handleReminderAction = (
    alert: ActiveReminderAlert,
    status: ReminderActionStatus
  ) => {
    setActiveReminderAlerts((prev) =>
      prev.filter((item) => item.occurrenceKey !== alert.occurrenceKey)
    );

    let snoozeUntilIso: string | undefined;
    if (status === 'snoozed') {
      const snoozeMs =
        alert.itemType === 'test' ? 60_000 : DEFAULT_SNOOZE_MINUTES * 60_000;
      const fireAtMs = Date.now() + snoozeMs;
      snoozeUntilIso = new Date(fireAtMs).toISOString();
      const snoozeEntry: ScheduledSnooze = {
        alertKey: `${alert.occurrenceKey}__snooze_${fireAtMs}`,
        occurrenceKey: alert.occurrenceKey,
        itemId: alert.itemId,
        itemType: alert.itemType,
        title: alert.title,
        subtitle: alert.subtitle,
        sourceLine: alert.sourceLine,
        scheduledDate: alert.scheduledDate,
        scheduledTime: alert.scheduledTime,
        preReminderMinutes: alert.preReminderMinutes,
        fireAtMs,
      };
      setSnoozedReminders((prev) => [
        ...prev.filter((s) => s.occurrenceKey !== alert.occurrenceKey),
        snoozeEntry,
      ]);
    } else {
      // Taken or Skipped cancels any pending snooze or test exact-time follow-on for this occurrence
      setSnoozedReminders((prev) =>
        prev.filter((s) => s.occurrenceKey !== alert.occurrenceKey)
      );
      if (alert.itemType === 'test' && testReminder?.id === alert.occurrenceKey) {
        testReminderRef.current = null;
        setTestReminder(null);
        setTestReminderCountdownSec(null);
      }
    }

    if (alert.itemType !== 'test' && reminderSchedule && activePatientId && userProfile) {
      // Sync "Taken" action back to Home & Care Plan checklist so UI stays consistent
      if (status === 'taken' && alert.itemType === 'medicine') {
        const matchedRem = reminderSchedule.medicineReminders.find((r) => r.id === alert.itemId);
        if (matchedRem) {
          const timeIdx = matchedRem.times.indexOf(alert.scheduledTime);
          const timelineRows = buildMedicationTimeline(summary.medications, 1, 8);
          const row = timelineRows.find((r) => r.medication.id === matchedRem.medicationId);
          const fallbackDose =
            (timeIdx >= 0 ? row?.doses[timeIdx] : undefined) ?? row?.doses[0];
          const checklistKey = fallbackDose
            ? fallbackDose.checklistKey
            : `d1__${matchedRem.medicationId}_t${Math.max(0, timeIdx)}`;
          if (!checkedTasks[checklistKey]) {
            const nextTasks = { ...checkedTasks, [checklistKey]: true };
            setCheckedTasks(nextTasks);
            const ids = Object.keys(nextTasks).filter((k) => nextTasks[k]).slice(0, 200);
            void updatePatientFields(activePatientId, { checkedTaskIds: ids }).catch(() => {});
          }
        }
      }

      const logEntry: ReminderLogEntry = {
        occurrenceKey: alert.occurrenceKey,
        itemId: alert.itemId,
        itemType: alert.itemType,
        title: alert.title,
        scheduledDate: alert.scheduledDate,
        scheduledTime: alert.scheduledTime,
        phase: alert.phase,
        status,
        actedAtIso: new Date().toISOString(),
        ...(snoozeUntilIso ? { snoozeUntilIso } : {}),
      };
      const updatedSchedule: ReminderScheduleRecord = {
        ...reminderSchedule,
        dailyLogs: [logEntry, ...reminderSchedule.dailyLogs].slice(0, 120),
      };
      setReminderSchedule(updatedSchedule);
      void saveReminderSchedule(activePatientId, userProfile.uid, updatedSchedule).catch(
        () => {
          setActionError('Could not save that reminder response right now.');
        }
      );
    }
  };

  const handleCreateInvite = async () => {
    if (!userProfile || userProfile.role !== 'patient') return;
    setInviteBusy(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      const created = await createInviteCode(userProfile.uid, userProfile.displayName);
      setInvites((prev) => [created, ...prev]);
      setInviteSuccess(`Created invite code ${created.code}. Share this one-time code with your caregiver.`);
    } catch {
      setInviteError('Could not create an invite code right now. Please try again.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleRevokeInvite = async (code: string) => {
    setInviteBusy(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      await revokeInviteCode(code);
      setInvites((prev) =>
        prev.map((inv) => (inv.code === code ? { ...inv, status: 'revoked' } : inv))
      );
      setInviteSuccess(`Invite code ${code} cancelled.`);
    } catch {
      setInviteError('Could not cancel that invite code. Please try again.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleRevokeCaregiver = async (caregiverId: string) => {
    if (!userProfile || userProfile.role !== 'patient') return;
    setInviteBusy(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      await revokeCaregiverAccess(userProfile.uid, caregiverId);
      setLinkedCaregivers((prev) => prev.filter((c) => c.caregiverId !== caregiverId));
      setInviteSuccess('Caregiver access removed immediately.');
    } catch {
      setInviteError('Could not remove that caregiver. Please try again.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleRedeemInvite = async (code: string) => {
    if (!userProfile || userProfile.role !== 'caregiver') return;
    setInviteBusy(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      const link = await redeemInviteCode(code, userProfile);
      setLinkedPatients((prev) => {
        const filtered = prev.filter((p) => p.patientId !== link.patientId);
        return [link, ...filtered];
      });
      setActivePatientId(link.patientId);
      await loadPatientData(link.patientId, 'caregiver', userProfile.uid);
      setInviteSuccess(`Linked successfully to ${link.patientName}.`);
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : 'Could not redeem that invite code.'
      );
    } finally {
      setInviteBusy(false);
    }
  };

  const handleUnlinkSelf = async (patientId: string) => {
    if (!userProfile || userProfile.role !== 'caregiver') return;
    setInviteBusy(true);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      await revokeCaregiverAccess(patientId, userProfile.uid);
      const remaining = linkedPatients.filter((p) => p.patientId !== patientId);
      setLinkedPatients(remaining);
      if (activePatientId === patientId) {
        if (remaining.length > 0) {
          setActivePatientId(remaining[0].patientId);
          await loadPatientData(remaining[0].patientId, 'caregiver', userProfile.uid);
        } else {
          setActivePatientId(null);
          setHasConfirmedSummary(false);
          setSummary(SAMPLE_DISCHARGE_SUMMARY);
          setSavedSummaries([]);
          setNotes([]);
          setContacts([]);
          setAlerts([]);
          setAskBeforeLeavingItems([]);
          setDrillSession(null);
          setHomeNurseRequests([]);
          setReminderSchedule(null);
          setActiveReminderAlerts([]);
          setSnoozedReminders([]);
          setTestReminder(null);
          setTestReminderCountdownSec(null);
        }
      }
      setInviteSuccess('Unlinked from that patient.');
    } catch {
      setInviteError('Could not unlink right now. Please try again.');
    } finally {
      setInviteBusy(false);
    }
  };

  const dayOnePlan = buildDayByDayPlan(summary, 1)[0];
  const dayOneTotalTasks = dayOnePlan ? dayOnePlan.items.length : summary.dailyTasks.length;
  const completedTaskCount = dayOnePlan
    ? dayOnePlan.items.filter((item) => checkedTasks[item.key]).length
    : summary.dailyTasks.filter((t) => checkedTasks[t.id]).length;
  const lowSupplyCount = useMemo(
    () => summary.medications.filter((m) => getEffectiveSupply(m).isLow).length,
    [summary.medications]
  );

  const isProtectedPage =
    currentPage === 'upload' ||
    currentPage === 'care-plan' ||
    currentPage === 'food-guide' ||
    currentPage === 'drill' ||
    currentPage === 'caregiver' ||
    currentPage === 'home-nurse' ||
    currentPage === 'reminders';

  const isPublicLegalOrInfoPage =
    currentPage === 'about' ||
    isLegalPolicyRoute(currentPage) ||
    currentPage === 'grievance' ||
    currentPage === 'privacy-controls';

  const renderContent = () => {
    // Public legal, grievance, and privacy-controls pages remain accessible anytime (including during onboarding)
    if (isLegalPolicyRoute(currentPage)) {
      return (
        <LegalPoliciesPage
          policy={currentPage}
          onNavigate={navigate}
          onOpenCookieSettings={() => setCookieSettingsOpen(true)}
          showReturnToSetup={Boolean(firebaseUser && !userProfile)}
        />
      );
    }

    if (currentPage === 'grievance') {
      return <GrievancePage userProfile={userProfile} onNavigate={navigate} />;
    }

    if (currentPage === 'privacy-controls') {
      return (
        <PrivacyControlsPanel
          userProfile={userProfile}
          cookieConsent={cookieConsent}
          onUpdatePrivacy={handleUpdatePrivacy}
          onExportData={handleExportUserData}
          onDeleteAccount={handleDeleteAccount}
          onOpenCookieSettings={() => setCookieSettingsOpen(true)}
          onNavigate={navigate}
          onSignIn={handleSignIn}
        />
      );
    }

    if (!authReady) {
      return (
        <LoadingState
          title="Checking sign-in status"
          description="Connecting to your private GharCare workspace."
        />
      );
    }

    // Signed-in user who has not yet completed age gate, consent, and role setup
    if (firebaseUser && !userProfile && !isPublicLegalOrInfoPage) {
      return (
        <RoleOnboarding
          defaultName={firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'GharCare User'}
          userEmail={firebaseUser.email || ''}
          loading={authBusy}
          error={authError}
          onSelectRole={handleSelectRole}
          onNavigate={navigate}
        />
      );
    }

    // Require login on protected data pages
    if (isProtectedPage && !firebaseUser) {
      return (
        <SignInPrompt
          title="Sign in to access your care workspace"
          description="Sign in with Google so GharCare can keep your discharge instructions private and let patients securely invite family caregivers with a one-time code."
          loading={authBusy}
          error={authError}
          onSignIn={handleSignIn}
          onNavigate={navigate}
        />
      );
    }

    // Caregiver signed in with no linked patient yet on data pages
    if (
      userProfile?.role === 'caregiver' &&
      !activePatientId &&
      (currentPage === 'upload' ||
        currentPage === 'care-plan' ||
        currentPage === 'food-guide' ||
        currentPage === 'drill' ||
        currentPage === 'home-nurse' ||
        currentPage === 'reminders')
    ) {
      return (
        <div className="space-y-6">
          <RedeemInviteForm
            loading={inviteBusy}
            error={inviteError}
            success={inviteSuccess}
            onRedeem={handleRedeemInvite}
          />
        </div>
      );
    }

    if (loadingWorkspace && isProtectedPage) {
      return (
        <LoadingState
          title="Loading care plan"
          description="Fetching your saved summary, checklist, and shared family updates."
        />
      );
    }

    if (workspaceError && isProtectedPage && activePatientId && userProfile) {
      return (
        <ErrorState
          title="Unable to load care plan"
          message={workspaceError}
          onRetry={() =>
            void loadPatientData(activePatientId, userProfile.role, userProfile.uid)
          }
        />
      );
    }

    if (currentPage === 'home') {
      const unresolvedAskCount = askBeforeLeavingItems.filter(
        (item) => (!item.summaryId || item.summaryId === summary.id) && item.status === 'unresolved'
      ).length;
      return (
        <div className="space-y-8">
          <HomePage
            summary={summary}
            savedSummaries={savedSummaries}
            hasConfirmedSummary={hasConfirmedSummary}
            workspaceView={workspaceView}
            onChangeWorkspaceView={handleChangeWorkspaceView}
            language={language}
            userProfile={userProfile}
            reminderSchedule={reminderSchedule}
            activeReminderAlerts={activeReminderAlerts}
            checkedTasks={checkedTasks}
            onToggleTask={(taskId) => void handleToggleTask(taskId)}
            completedTaskCount={completedTaskCount}
            totalTaskCount={dayOneTotalTasks}
            unresolvedAskCount={unresolvedAskCount}
            askBeforeLeavingItems={askBeforeLeavingItems}
            homeNurseRequests={homeNurseRequests}
            alerts={alerts}
            contacts={effectiveContacts}
            linkedCaregiverCount={linkedCaregivers.length}
            linkedCaregivers={linkedCaregivers}
            linkedPatients={linkedPatients}
            activePatientId={activePatientId}
            invites={invites}
            inviteBusy={inviteBusy}
            inviteError={inviteError}
            onCreateInvite={
              userProfile?.role === 'patient' ? handleCreateInvite : undefined
            }
            onSelectPatient={handleSelectPatient}
            onSelectSavedSummary={
              activePatientId && userProfile ? handleSelectSavedSummary : undefined
            }
            onDeleteSavedSummary={
              activePatientId && userProfile?.role === 'patient'
                ? handleDeleteSavedSummary
                : undefined
            }
            onUpdateDisplayName={userProfile ? handleUpdateDisplayName : undefined}
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onReminderAction={handleReminderAction}
            onOpenReportProblem={
              activePatientId && userProfile ? () => setReportModalOpen(true) : undefined
            }
            onNavigate={navigate}
            onOpenAskBeforeLeaving={openAskBeforeLeaving}
            onOpenFamilyJournal={openFamilyJournal}
            onOpenChatDrawer={handleOpenChatDrawer}
            notes={notes}
            unreadChatCount={unreadChatCount}
            canQuickPostNote={Boolean(firebaseUser && userProfile && activePatientId)}
            onQuickAddNote={handleQuickAddHomeNote}
            onLoadSample={async () => {
              setActionError(null);
              try {
                await handleLoadSample();
              } catch (err) {
                setActionError(
                  'Could not load the sample summary right now. Please try again.'
                );
                throw err;
              }
            }}
          />
          {!firebaseUser && (
            <SignInPrompt
              loading={authBusy}
              error={authError}
              onSignIn={handleSignIn}
              onNavigate={navigate}
            />
          )}
        </div>
      );
    }

    if (currentPage === 'upload') {
      return (
        <UploadPage
          summary={summary}
          savedSummaries={savedSummaries}
          canDeleteSummary={userProfile?.role === 'patient'}
          saving={savingSummary}
          onApplySummary={handleApplySummary}
          onSelectSavedSummary={
            activePatientId && userProfile ? handleSelectSavedSummary : undefined
          }
          onDeleteSavedSummary={
            activePatientId && userProfile?.role === 'patient'
              ? handleDeleteSavedSummary
              : undefined
          }
          onLoadSample={handleLoadSample}
          onNavigate={navigate}
        />
      );
    }

    if (currentPage === 'care-plan') {
      return (
        <CarePlanPage
          summary={summary}
          language={language}
          onChangeLanguage={handleChangeLanguage}
          checkedTasks={checkedTasks}
          onToggleTask={handleToggleTask}
          onResetDayTasks={handleResetDayTasks}
          onResetTasks={handleResetTasks}
          doctorQuestions={doctorQuestions}
          onAddDoctorQuestion={handleAddDoctorQuestion}
          onRemoveDoctorQuestion={handleRemoveDoctorQuestion}
          askBeforeLeavingItems={askBeforeLeavingItems}
          onAddAskBeforeLeaving={handleAddAskBeforeLeaving}
          onClarifyAskBeforeLeaving={handleClarifyAskBeforeLeaving}
          onNavigate={navigate}
          onOpenReportProblem={
            activePatientId && userProfile ? () => setReportModalOpen(true) : undefined
          }
          contacts={effectiveContacts}
          onAddContact={handleAddRefillContact}
          onUpdateMedicationSupply={handleUpdateMedicationSupply}
          onPostRefillToChat={
            activePatientId && userProfile ? handleQuickAddHomeNote : undefined
          }
        />
      );
    }

    if (currentPage === 'food-guide') {
      return (
        <FoodGuidePage
          key={`${activePatientId ?? 'none'}_${summary.id}`}
          summary={summary}
          askItems={askBeforeLeavingItems}
          onAddAskItem={handleAddAskBeforeLeaving}
          onOpenAskBeforeLeaving={openAskBeforeLeaving}
          onNavigate={navigate}
        />
      );
    }

    if (currentPage === 'drill') {
      return (
        <DrillPage
          key={`${activePatientId ?? 'none'}_${summary.id}_${hasConfirmedSummary ? '1' : '0'}`}
          summary={summary}
          hasConfirmedSummary={hasConfirmedSummary}
          language={language}
          onChangeLanguage={handleChangeLanguage}
          askItems={askBeforeLeavingItems}
          onAddAskItem={handleAddAskBeforeLeaving}
          onClarifyAskItem={handleClarifyAskBeforeLeaving}
          savedSession={drillSession}
          onSaveDrillSession={handleSaveDrillSession}
          initialTab={drillInitialTab}
          tabOpenSeq={drillTabSeq}
          onNavigate={navigate}
        />
      );
    }

    if (currentPage === 'caregiver' && userProfile) {
      return (
        <CaregiverPage
          userProfile={userProfile}
          summary={summary}
          language={language}
          checkedTasks={checkedTasks}
          checkedShift={checkedShift}
          onToggleShift={handleToggleShift}
          notes={notes}
          notesError={notesError}
          initialTab={caregiverInitialTab}
          tabOpenSeq={caregiverTabSeq}
          onAddNote={handleAddNote}
          onDeleteNote={handleDeleteNote}
          contacts={contacts}
          onAddContact={handleAddContact}
          onDeleteContact={handleDeleteContact}
          invites={invites}
          linkedCaregivers={linkedCaregivers}
          onCreateInvite={handleCreateInvite}
          onRevokeInvite={handleRevokeInvite}
          onRevokeCaregiver={handleRevokeCaregiver}
          linkedPatients={linkedPatients}
          activePatientId={activePatientId}
          onSelectPatient={handleSelectPatient}
          onRedeemInvite={handleRedeemInvite}
          onUnlinkSelf={handleUnlinkSelf}
          inviteBusy={inviteBusy}
          inviteError={inviteError}
          inviteSuccess={inviteSuccess}
          onNavigate={navigate}
          alerts={alerts}
          alertsError={alertsError}
          onAcknowledgeAlert={handleAcknowledgeAlert}
          onOpenReportProblem={() => setReportModalOpen(true)}
        />
      );
    }

    if (currentPage === 'home-nurse') {
      return (
        <HomeNursePage
          summary={summary}
          requests={homeNurseRequests}
          onCreateRequest={handleCreateHomeNurseRequest}
          onUpdateStatus={handleUpdateHomeNurseRequestStatus}
          onNavigate={navigate}
        />
      );
    }

    if (currentPage === 'reminders') {
      return (
        <RemindersPage
          summary={summary}
          hasConfirmedSummary={hasConfirmedSummary}
          schedule={reminderSchedule}
          saving={savingReminders}
          notifPermission={notifPermission}
          testReminderCountdownSec={testReminderCountdownSec}
          onRequestNotifPermission={handleRequestNotifPermission}
          pushSupported={pushSupported}
          pushEnabled={pushEnabled}
          pushBusy={pushBusy}
          pushError={pushError}
          onEnablePush={handleEnablePush}
          onDisablePush={handleDisablePush}
          onSendInstantPopTest={handleSendInstantPopTest}
          onSaveSchedule={handleSaveReminderSchedule}
          onStartTestReminder={handleStartTestReminder}
          onCancelTestReminder={handleCancelTestReminder}
          onQuickAction={handleReminderAction}
          onNavigate={navigate}
          doctorQuestions={doctorQuestions}
          onAddDoctorQuestion={handleAddDoctorQuestion}
          onRemoveDoctorQuestion={handleRemoveDoctorQuestion}
          contacts={effectiveContacts}
          onAddContact={handleAddRefillContact}
          onUpdateMedicationSupply={handleUpdateMedicationSupply}
          onPostRefillToChat={
            activePatientId && userProfile ? handleQuickAddHomeNote : undefined
          }
        />
      );
    }

    return (
      <AboutPage
        textScale={textScale}
        onChangeTextScale={handleChangeTextScale}
        onNavigate={navigate}
      />
    );
  };

  return (
    <>
      <PageAutoTranslator
        language={language}
        routeKey={currentPage}
        onTranslatingChange={setTranslatingPage}
      />
      <Layout
        currentPage={currentPage}
        onNavigate={navigate}
        textScale={textScale}
        onChangeTextScale={handleChangeTextScale}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        translatingPage={translatingPage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        workspaceView={workspaceView}
        onChangeWorkspaceView={handleChangeWorkspaceView}
        activePatientName={summary.patientName}
        rightPanelOpen={
          rightPanelOpen &&
          currentPage !== 'drill' &&
          !isPublicLegalOrInfoPage &&
          !(firebaseUser && !userProfile)
        }
        onToggleRightPanel={
          currentPage !== 'drill' && !isPublicLegalOrInfoPage
            ? handleToggleRightPanel
            : undefined
        }
        rightPanel={
          currentPage !== 'drill' && !isPublicLegalOrInfoPage ? (
            <WorkspaceInfoPanel
              workspaceView={workspaceView}
              summary={summary}
              hasConfirmedSummary={hasConfirmedSummary}
              completedTaskCount={completedTaskCount}
              totalTaskCount={dayOneTotalTasks}
              lowSupplyCount={lowSupplyCount}
              alerts={alerts}
              contacts={effectiveContacts}
              linkedCaregiverCount={linkedCaregivers.length}
              canReportProblem={Boolean(activePatientId && userProfile)}
              onNavigate={navigate}
              onOpenReportProblem={
                activePatientId && userProfile ? () => setReportModalOpen(true) : undefined
              }
              onClose={handleToggleRightPanel}
            />
          ) : undefined
        }
        userProfile={userProfile}
        authSignedIn={Boolean(firebaseUser)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        linkedPatients={linkedPatients}
        activePatientId={activePatientId}
        onSelectPatient={handleSelectPatient}
        alerts={alerts}
        onAcknowledgeAlert={handleAcknowledgeAlert}
        onOpenCookieSettings={() => setCookieSettingsOpen(true)}
        unreadChatCount={unreadChatCount}
        chatDrawerOpen={chatDrawerOpen}
        onOpenChatDrawer={handleOpenChatDrawer}
        onToggleChatDrawer={() => {
          if (chatDrawerOpen) {
            setChatDrawerOpen(false);
          } else {
            handleOpenChatDrawer();
          }
        }}
      >
      {userProfile && userProfile.consentAccepted === false && currentPage !== 'privacy-controls' && (
        <div
          role="status"
          className="no-print mb-5 flex flex-col gap-3 rounded-xl border border-[#F5D799] bg-[#FEF8EC] p-4 text-sm text-[#6B3F0B] sm:flex-row sm:items-center sm:justify-between"
        >
          <span>
            Your data processing consent is currently withdrawn and non-essential tracking is disabled. You can export your data, restore consent, or permanently erase your account anytime.
          </span>
          <button
            type="button"
            onClick={() => navigate('privacy-controls')}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg bg-[#0D6E6E] px-3.5 text-xs font-semibold text-white hover:bg-[#095555] transition-colors cursor-pointer"
          >
            Open Privacy &amp; Data Controls
          </button>
        </div>
      )}
      {actionError && (
        <div className="mb-5">
          <ErrorState
            message={actionError}
            onRetry={() => setActionError(null)}
            retryLabel="Dismiss"
            compact
          />
        </div>
      )}
      {activeReminderAlerts.length > 0 && (
        <ReminderAlertBanner
          alerts={activeReminderAlerts}
          onAction={handleReminderAction}
        />
      )}
      {renderContent()}
      <FamilyChatDrawer
        open={chatDrawerOpen}
        onOpen={handleOpenChatDrawer}
        onClose={() => setChatDrawerOpen(false)}
        nightMode={currentPage === 'drill'}
        language={language}
        unreadCount={unreadChatCount}
        authSignedIn={Boolean(firebaseUser)}
        userProfile={userProfile}
        activePatientId={activePatientId}
        patientName={summary.patientName}
        notes={notes}
        journalError={notesError}
        tasksDone={completedTaskCount}
        tasksTotal={dayOneTotalTasks}
        shiftDone={summary.shiftChecklist.filter((s) => checkedShift[s.id]).length}
        shiftTotal={summary.shiftChecklist.length}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        onSignIn={handleSignIn}
        onOpenCaregiverHub={openFamilyJournal}
      />
      {activePatientId && userProfile && (
        <ReportProblemModal
          open={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          warningSigns={summary.warningSigns}
          language={language}
          onSubmitReport={handleCreateAlert}
        />
      )}
      <CookieConsentBanner
        preferences={cookieConsent}
        forceOpen={cookieSettingsOpen}
        isMinorLocked={Boolean(userProfile?.isMinor)}
        onSave={handleSaveCookieConsent}
        onCloseForceOpen={() => setCookieSettingsOpen(false)}
        onNavigate={navigate}
      />
    </Layout>
    </>
  );
}
