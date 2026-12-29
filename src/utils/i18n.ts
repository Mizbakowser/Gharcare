export type AppLanguage = 'en' | 'te' | 'hi';

export const LANGUAGE_OPTIONS: Array<{
  id: AppLanguage;
  nativeLabel: string;
  englishName: string;
  bcp47: string;
}> = [
  { id: 'en', nativeLabel: 'English', englishName: 'English', bcp47: 'en-IN' },
  { id: 'te', nativeLabel: 'తెలుగు', englishName: 'Telugu', bcp47: 'te-IN' },
  { id: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi', bcp47: 'hi-IN' },
];

export interface GlobalVoiceCopy {
  languageLabel: string;
  readPageLabel: string;
  stopReadingLabel: string;
  startingAudioLabel: string;
  translatingPageLabel: string;
  readNoteLabel: string;
  signInForVoice: (langName: string) => string;
  noVoiceAvailable: (langName: string) => string;
  speechUnsupported: string;
  audioError: string;
  familyChatLabel: string;
}

export const GLOBAL_VOICE_COPY: Record<AppLanguage, GlobalVoiceCopy> = {
  en: {
    languageLabel: 'Language',
    readPageLabel: 'Read page aloud',
    stopReadingLabel: 'Stop reading',
    startingAudioLabel: 'Starting voice...',
    translatingPageLabel: 'Translating page...',
    readNoteLabel: 'Listen to note',
    signInForVoice: (langName) =>
      `Could not reach ${langName} voice service right now. Please try again.`,
    noVoiceAvailable: (langName) =>
      `Could not play ${langName} audio right now. Please check your connection and try again.`,
    speechUnsupported: 'Read aloud is not supported in this browser.',
    audioError: 'Could not generate spoken audio right now. Please try again.',
    familyChatLabel: 'Family Chat',
  },
  te: {
    languageLabel: 'భాష',
    readPageLabel: 'పేజీని చదివి వినిపించండి',
    stopReadingLabel: 'చదవడం ఆపండి',
    startingAudioLabel: 'తెలుగు స్వరం సిద్ధమవుతోంది...',
    translatingPageLabel: 'తెలుగులోకి అనువదిస్తున్నాము...',
    readNoteLabel: 'గమనిక వినండి',
    signInForVoice: () =>
      'ప్రస్తుతం తెలుగు స్వర సేవ అందుబాటులో లేదు. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
    noVoiceAvailable: () =>
      'ప్రస్తుతం తెలుగు స్వరం వినిపించలేకపోయాము. దయచేసి మీ అంతర్జాల సంధానం చూసి మళ్లీ ప్రయత్నించండి.',
    speechUnsupported: 'ఈ విహారిణిలో చదివి వినిపించే సదుపాయం అందుబాటులో లేదు.',
    audioError: 'ప్రస్తుతం తెలుగు స్వరం వినిపించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    familyChatLabel: 'కుటుంబ సంభాషణ',
  },
  hi: {
    languageLabel: 'भाषा',
    readPageLabel: 'पृष्ठ बोलकर सुनाएं',
    stopReadingLabel: 'पढ़ना बंद करें',
    startingAudioLabel: 'हिन्दी आवाज़ तैयार हो रही है...',
    translatingPageLabel: 'हिन्दी में अनुवाद हो रहा है...',
    readNoteLabel: 'संदेश सुनें',
    signInForVoice: () =>
      'अभी हिन्दी आवाज़ सेवा उपलब्ध नहीं हो सकी। कृपया कुछ देर बाद फिर प्रयास करें।',
    noVoiceAvailable: () =>
      'अभी हिन्दी आवाज़ नहीं सुनाई जा सकी। कृपया अपना इंटरनेट जाँचकर फिर प्रयास करें।',
    speechUnsupported: 'इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है।',
    audioError: 'अभी हिन्दी आवाज़ नहीं चला सके। कृपया फिर से प्रयास करें।',
    familyChatLabel: 'परिवार संवाद',
  },
};

export interface AppUiCopy {
  disclaimer: string;
  footerSub: string;
  nav: {
    dashboard: string;
    carePlan: string;
    foodGuide: string;
    reminders: string;
    drill: string;
    caregiverHub: string;
    homeNurse: string;
    uploadSummary: string;
    about: string;
    familyChat: string;
    chatShort: string;
    mobileHome: string;
    mobilePlan: string;
    mobileFood: string;
    mobileRemind: string;
    mobileChat: string;
  };
  profile: {
    label: string;
    guestMode: string;
    guestHint: string;
    patientAccount: string;
    caregiverAccount: string;
    viewingPatient: string;
    appearance: string;
    light: string;
    dark: string;
    textSize: string;
    privacyControls: string;
    signIn: string;
    signOut: string;
  };
  footer: {
    privacyPolicy: string;
    termsOfService: string;
    refundPolicy: string;
    cookiePolicy: string;
    cookieSettings: string;
    privacyControls: string;
    grievanceOfficer: string;
  };
  alertBanner: {
    urgentAlert: string;
    unseenCount: (n: number) => string;
    reportedBy: (name: string) => string;
    sourceLine: string;
    contactDoctor: string;
    call108: string;
    viewAlerts: string;
    markAsSeen: string;
  };
  sampleNotice: {
    prefix: string;
    bodyBeforeName: string;
    bodyAfterName: string;
    uploadYours: string;
  };
  home: {
    goodMorning: string;
    goodAfternoon: string;
    goodEvening: string;
    doneToday: (done: number, total: number) => { count: string; suffix: string };
    uploadSummary: string;
    nextMedicine: string;
    dueNow: string;
    inMinutes: (m: number) => string;
    inHours: (h: number) => string;
    inHoursMinutes: (h: number, m: number) => string;
    today: string;
    tomorrow: string;
    slidePillLabel: string;
    takenPrefix: string;
    setReminderTimes: string;
    viewCarePlan: string;
    noNextMedicine: string;
    openCarePlan: string;
    drillTitle: string;
    drillSub: string;
    askTitle: string;
    askSubDefault: string;
    askSubCount: (n: number) => string;
    familyChatTitle: string;
    newMessages: (n: number) => string;
    openChat: string;
    chatEmptyHint: string;
    quickNotePlaceholder: string;
    writeFamilyNote: string;
    loadSampleSummary: string;
    todaysTimeline: string;
    fullPlan: string;
    noStepsYet: string;
    showFewer: string;
    showMore: (n: number) => string;
    slotMorning: string;
    slotAfternoon: string;
    slotEvening: string;
    slotAnytime: string;
    slotAsNeeded: string;
  };
  chatDrawer: {
    liveSubtitle: (patientName: string) => string;
    defaultSubtitle: string;
    fullView: string;
    signInTitle: string;
    signInBody: string;
    signInBtn: string;
    linkTitle: string;
    linkBody: string;
    openCaregiverHub: string;
  };
}

export const APP_UI_COPY: Record<AppLanguage, AppUiCopy> = {
  en: {
    disclaimer:
      "GharCare explains your doctor's discharge instructions. It does not diagnose, prescribe, or replace medical care.",
    footerSub:
      'Always confirm medication doses and warning signs with your doctor or licensed pharmacist.',
    nav: {
      dashboard: 'Dashboard',
      carePlan: 'Care Plan',
      foodGuide: 'Food Guide',
      reminders: 'Reminders',
      drill: '2 AM Drill',
      caregiverHub: 'Caregiver Hub',
      homeNurse: 'Request Home Nurse',
      uploadSummary: 'Upload Summary',
      about: 'About',
      familyChat: 'Family Chat',
      chatShort: 'Chat',
      mobileHome: 'Home',
      mobilePlan: 'Plan',
      mobileFood: 'Food',
      mobileRemind: 'Remind',
      mobileChat: 'Chat',
    },
    profile: {
      label: 'Profile',
      guestMode: 'Guest Mode',
      guestHint: 'Sign in to save your Care Plan and sync with family.',
      patientAccount: 'Patient account',
      caregiverAccount: 'Caregiver account',
      viewingPatient: 'Viewing patient',
      appearance: 'Appearance',
      light: 'Light',
      dark: 'Dark',
      textSize: 'Text size',
      privacyControls: 'Privacy & Data Controls',
      signIn: 'Sign in',
      signOut: 'Sign out',
    },
    footer: {
      privacyPolicy: 'Privacy Policy',
      termsOfService: 'Terms of Service',
      refundPolicy: 'Refund Policy',
      cookiePolicy: 'Cookie Policy',
      cookieSettings: 'Cookie Settings',
      privacyControls: 'Privacy & Data Controls',
      grievanceOfficer: 'Grievance Officer / Data Protection Contact',
    },
    alertBanner: {
      urgentAlert: 'Urgent in-app alert',
      unseenCount: (n) => ` (${n} unseen)`,
      reportedBy: (name) => `Reported by ${name}`,
      sourceLine: 'Source line',
      contactDoctor: 'Please contact the doctor, or call 108 in an emergency.',
      call108: 'Call 108',
      viewAlerts: 'View alerts',
      markAsSeen: 'Mark as seen',
    },
    sampleNotice: {
      prefix: 'Sample data:',
      bodyBeforeName: 'Fictional example for',
      bodyAfterName: '. Upload your own discharge paper to save a real Care Plan.',
      uploadYours: 'Upload yours →',
    },
    home: {
      goodMorning: 'Good morning',
      goodAfternoon: 'Good afternoon',
      goodEvening: 'Good evening',
      doneToday: (done, total) => ({
        count: `${done} of ${total}`,
        suffix: 'done today',
      }),
      uploadSummary: 'Upload summary',
      nextMedicine: 'Next medicine',
      dueNow: 'Due now',
      inMinutes: (m) => `In ${m}m`,
      inHours: (h) => `In ${h}h`,
      inHoursMinutes: (h, m) => `In ${h}h ${m}m`,
      today: 'Today',
      tomorrow: 'Tomorrow',
      slidePillLabel: 'Slide pill to mark taken',
      takenPrefix: 'Taken',
      setReminderTimes: 'Set reminder times',
      viewCarePlan: 'View Care Plan',
      noNextMedicine:
        'No medicine is scheduled next. Open your Care Plan or upload a discharge summary.',
      openCarePlan: 'Open Care Plan',
      drillTitle: '2 AM Drill',
      drillSub: 'Calm night-mode care practice',
      askTitle: 'Ask Before You Leave',
      askSubDefault: 'Questions for your doctor',
      askSubCount: (n) => `${n} doctor ${n === 1 ? 'question' : 'questions'} to confirm`,
      familyChatTitle: 'Family Care Chat',
      newMessages: (n) => `· ${n} new`,
      openChat: 'Open chat',
      chatEmptyHint: 'Share a quick handover or care update with family.',
      quickNotePlaceholder: 'Write a quick note...',
      writeFamilyNote: 'Write a family note',
      loadSampleSummary: 'Load sample summary',
      todaysTimeline: "Today's timeline",
      fullPlan: 'Full plan',
      noStepsYet: "No steps yet. Upload a discharge summary to see today's schedule.",
      showFewer: 'Show fewer',
      showMore: (n) => `Show ${n} more`,
      slotMorning: 'Morning',
      slotAfternoon: 'Afternoon',
      slotEvening: 'Evening',
      slotAnytime: 'Anytime',
      slotAsNeeded: 'As needed',
    },
    chatDrawer: {
      liveSubtitle: (patientName) => `${patientName} · Live notes & handovers`,
      defaultSubtitle: 'Live family notes & shift handovers',
      fullView: 'Full view',
      signInTitle: 'Sign in to open Family Care Chat',
      signInBody:
        'Share real-time medicine updates, meal notes, and shift handovers with linked family caregivers.',
      signInBtn: 'Sign in with Google',
      linkTitle: 'Link a patient to start chatting',
      linkBody:
        "Enter your patient's 6-character share code in Caregiver Hub to join their live family chat journal.",
      openCaregiverHub: 'Open Caregiver Hub',
    },
  },
  te: {
    disclaimer:
      'GharCare మీ వైద్యుడు ఇచ్చిన ఆసుపత్రి విడుదల సూచనలను సరళంగా వివరిస్తుంది. ఇది వ్యాధి నిర్ధారణ చేయదు, మందులు సూచించదు లేదా వైద్య చికిత్సకు ప్రత్యామ్నాయం కాదు.',
    footerSub:
      'మందుల మోతాదులు మరియు హెచ్చరిక సంకేతాలను ఎప్పుడూ మీ వైద్యుడు లేదా ఫార్మసిస్ట్‌తో నిర్ధారించుకోండి.',
    nav: {
      dashboard: 'ప్రధాన పుట',
      carePlan: 'సంరక్షణ ప్రణాళిక',
      foodGuide: 'ఆహార మార్గదర్శి',
      reminders: 'జ్ఞాపికలు',
      drill: 'రాత్రి 2 గంటల అభ్యాసం',
      caregiverHub: 'సంరక్షకుల కేంద్రం',
      homeNurse: 'ఇంటి నర్సు సేవ',
      uploadSummary: 'సారాంశం చేర్చండి',
      about: 'మా గురించి',
      familyChat: 'కుటుంబ సంభాషణ',
      chatShort: 'సంభాషణ',
      mobileHome: 'ప్రధానం',
      mobilePlan: 'ప్రణాళిక',
      mobileFood: 'ఆహారం',
      mobileRemind: 'జ్ఞాపిక',
      mobileChat: 'సంభాషణ',
    },
    profile: {
      label: 'వివరాలు',
      guestMode: 'అతిథి వినియోగం',
      guestHint: 'మీ సంరక్షణ ప్రణాళికను భద్రపరచుకోవడానికి మరియు కుటుంబంతో పంచుకోవడానికి ప్రవేశించండి.',
      patientAccount: 'రోగి ఖాతా',
      caregiverAccount: 'సంరక్షకుని ఖాతా',
      viewingPatient: 'చూస్తున్న రోగి',
      appearance: 'రూపం',
      light: 'వెలుతురు',
      dark: 'చీకటి',
      textSize: 'అక్షర పరిమాణం',
      privacyControls: 'గోప్యత & సమాచార నియంత్రణలు',
      signIn: 'ప్రవేశించండి',
      signOut: 'నిష్క్రమించండి',
    },
    footer: {
      privacyPolicy: 'గోప్యతా విధానం',
      termsOfService: 'సేవా నిబంధనలు',
      refundPolicy: 'వాపసు విధానం',
      cookiePolicy: 'కుకీ విధానం',
      cookieSettings: 'కుకీ అమరికలు',
      privacyControls: 'గోప్యత & సమాచార నియంత్రణలు',
      grievanceOfficer: 'ఫిర్యాదు అధికారి / సమాచార రక్షణ సంప్రదింపు',
    },
    alertBanner: {
      urgentAlert: 'తక్షణ హెచ్చరిక',
      unseenCount: (n) => ` (${n} చూడనివి)`,
      reportedBy: (name) => `${name} తెలియజేశారు`,
      sourceLine: 'మూల వాక్యం',
      contactDoctor: 'దయచేసి వైద్యుడిని సంప్రదించండి, లేదా అత్యవసర పరిస్థితిలో 108 కు కాల్ చేయండి.',
      call108: '108 కు కాల్ చేయండి',
      viewAlerts: 'హెచ్చరికలు చూడండి',
      markAsSeen: 'చూసినట్లు గుర్తించండి',
    },
    sampleNotice: {
      prefix: 'నమూనా వివరాలు:',
      bodyBeforeName: 'ఇది కల్పిత ఉదాహరణ —',
      bodyAfterName: '. మీ అసలు సంరక్షణ ప్రణాళికను భద్రపరచుకోవడానికి మీ ఆసుపత్రి విడుదల పత్రాన్ని చేర్చండి.',
      uploadYours: 'మీ పత్రం చేర్చండి →',
    },
    home: {
      goodMorning: 'శుభోదయం',
      goodAfternoon: 'శుభ మధ్యాహ్నం',
      goodEvening: 'శుభ సాయంత్రం',
      doneToday: (done, total) => ({
        count: `${total} లో ${done}`,
        suffix: 'ఈరోజు పూర్తయ్యాయి',
      }),
      uploadSummary: 'సారాంశం చేర్చండి',
      nextMedicine: 'తదుపరి మందు',
      dueNow: 'ఇప్పుడే వేసుకోవాలి',
      inMinutes: (m) => `${m} నిమిషాల్లో`,
      inHours: (h) => `${h} గంటల్లో`,
      inHoursMinutes: (h, m) => `${h} గం ${m} ని లో`,
      today: 'ఈరోజు',
      tomorrow: 'రేపు',
      slidePillLabel: 'వేసుకున్నట్లు గుర్తించడానికి మాత్రను జరపండి',
      takenPrefix: 'వేసుకున్నారు',
      setReminderTimes: 'జ్ఞాపిక సమయాలు నిర్ణయించండి',
      viewCarePlan: 'సంరక్షణ ప్రణాళిక చూడండి',
      noNextMedicine:
        'తదుపరి షెడ్యూల్ చేసిన మందు లేదు. మీ సంరక్షణ ప్రణాళికను తెరవండి లేదా ఆసుపత్రి విడుదల పత్రాన్ని చేర్చండి.',
      openCarePlan: 'సంరక్షణ ప్రణాళిక తెరవండి',
      drillTitle: 'రాత్రి 2 గంటల అభ్యాసం',
      drillSub: 'రాత్రిపూట ప్రశాంతమైన సంరక్షణ సాధన',
      askTitle: 'వెళ్లే ముందు అడగండి',
      askSubDefault: 'మీ వైద్యుడిని అడగాల్సిన ప్రశ్నలు',
      askSubCount: (n) => `వైద్యుడితో నిర్ధారించుకోవాల్సిన ${n} ${n === 1 ? 'ప్రశ్న' : 'ప్రశ్నలు'}`,
      familyChatTitle: 'కుటుంబ సంరక్షణ సంభాషణ',
      newMessages: (n) => `· ${n} కొత్తవి`,
      openChat: 'సంభాషణ తెరవండి',
      chatEmptyHint: 'కుటుంబ సభ్యులతో బాధ్యత అప్పగింత లేదా సంరక్షణ సమాచారాన్ని పంచుకోండి.',
      quickNotePlaceholder: 'చిన్న గమనిక రాయండి...',
      writeFamilyNote: 'కుటుంబ గమనిక రాయండి',
      loadSampleSummary: 'నమూనా సారాంశం చూడండి',
      todaysTimeline: 'ఈరోజు సమయ పట్టిక',
      fullPlan: 'పూర్తి ప్రణాళిక',
      noStepsYet: 'ఇంకా పనులు లేవు. ఈరోజు పట్టిక చూడటానికి ఆసుపత్రి విడుదల పత్రాన్ని చేర్చండి.',
      showFewer: 'తక్కువ చూపించు',
      showMore: (n) => `మరో ${n} చూపించు`,
      slotMorning: 'ఉదయం',
      slotAfternoon: 'మధ్యాహ్నం',
      slotEvening: 'సాయంత్రం',
      slotAnytime: 'ఎప్పుడైనా',
      slotAsNeeded: 'అవసరమైనప్పుడు',
    },
    chatDrawer: {
      liveSubtitle: (patientName) => `${patientName} · తక్షణ గమనికలు & బాధ్యత అప్పగింతలు`,
      defaultSubtitle: 'కుటుంబ గమనికలు & బాధ్యత అప్పగింతలు',
      fullView: 'పూర్తి వీక్షణ',
      signInTitle: 'కుటుంబ సంభాషణ తెరవడానికి ప్రవేశించండి',
      signInBody:
        'అనుసంధానమైన కుటుంబ సంరక్షకులతో మందుల సమాచారం, ఆహార గమనికలు మరియు బాధ్యత అప్పగింతలను పంచుకోండి.',
      signInBtn: 'గూగుల్ ద్వారా ప్రవేశించండి',
      linkTitle: 'సంభాషణ ప్రారంభించడానికి రోగిని జతచేయండి',
      linkBody:
        'కుటుంబ సంరక్షణ సంభాషణలో చేరడానికి సంరక్షకుల కేంద్రంలో రోగి ఇచ్చిన సంకేతాన్ని నమోదు చేయండి.',
      openCaregiverHub: 'సంరక్షకుల కేంద్రం తెరవండి',
    },
  },
  hi: {
    disclaimer:
      'GharCare आपके चिकित्सक के अस्पताल से छुट्टी के निर्देशों को सरल भाषा में समझाता है। यह रोग का निदान नहीं करता, दवा नहीं लिखता और चिकित्सा देखभाल का विकल्प नहीं है।',
    footerSub:
      'दवाओं की खुराक और चेतावनी संकेतों की पुष्टि हमेशा अपने चिकित्सक या पंजीकृत औषधालय से करें।',
    nav: {
      dashboard: 'मुख्य पृष्ठ',
      carePlan: 'देखभाल योजना',
      foodGuide: 'आहार मार्गदर्शिका',
      reminders: 'स्मरण-पत्र',
      drill: 'रात 2 बजे का अभ्यास',
      caregiverHub: 'देखभाल केंद्र',
      homeNurse: 'गृह नर्स सेवा',
      uploadSummary: 'सारांश जोड़ें',
      about: 'परिचय',
      familyChat: 'परिवार संवाद',
      chatShort: 'संवाद',
      mobileHome: 'मुख्य',
      mobilePlan: 'योजना',
      mobileFood: 'आहार',
      mobileRemind: 'स्मरण',
      mobileChat: 'संवाद',
    },
    profile: {
      label: 'विवरण',
      guestMode: 'अतिथि उपयोग',
      guestHint: 'अपनी देखभाल योजना सहेजने और परिवार के साथ जोड़ने के लिए प्रवेश करें।',
      patientAccount: 'रोगी खाता',
      caregiverAccount: 'देखभालकर्ता खाता',
      viewingPatient: 'चुने गए रोगी',
      appearance: 'रूप-रंग',
      light: 'उजला',
      dark: 'गहरा',
      textSize: 'अक्षर आकार',
      privacyControls: 'गोपनीयता एवं जानकारी नियंत्रण',
      signIn: 'प्रवेश करें',
      signOut: 'बाहर निकलें',
    },
    footer: {
      privacyPolicy: 'गोपनीयता नीति',
      termsOfService: 'सेवा की शर्तें',
      refundPolicy: 'धनवापसी नीति',
      cookiePolicy: 'कुकी नीति',
      cookieSettings: 'कुकी व्यवस्था',
      privacyControls: 'गोपनीयता एवं जानकारी नियंत्रण',
      grievanceOfficer: 'शिकायत अधिकारी / जानकारी सुरक्षा संपर्क',
    },
    alertBanner: {
      urgentAlert: 'तत्काल चेतावनी',
      unseenCount: (n) => ` (${n} अनदेखी)`,
      reportedBy: (name) => `${name} ने सूचना दी`,
      sourceLine: 'मूल पंक्ति',
      contactDoctor: 'कृपया चिकित्सक से संपर्क करें, या आपात स्थिति में 108 पर कॉल करें।',
      call108: '108 पर कॉल करें',
      viewAlerts: 'चेतावनियाँ देखें',
      markAsSeen: 'देखा हुआ चिह्नित करें',
    },
    sampleNotice: {
      prefix: 'नमूना विवरण:',
      bodyBeforeName: 'यह केवल काल्पनिक उदाहरण है —',
      bodyAfterName: '। अपनी वास्तविक देखभाल योजना सहेजने के लिए अपना अस्पताल से छुट्टी का कागज़ जोड़ें।',
      uploadYours: 'अपना कागज़ जोड़ें →',
    },
    home: {
      goodMorning: 'सुप्रभात',
      goodAfternoon: 'नमस्कार',
      goodEvening: 'शुभ संध्या',
      doneToday: (done, total) => ({
        count: `${total} में से ${done}`,
        suffix: 'आज पूरे हुए',
      }),
      uploadSummary: 'सारांश जोड़ें',
      nextMedicine: 'अगली दवा',
      dueNow: 'अभी लेनी है',
      inMinutes: (m) => `${m} मिनट में`,
      inHours: (h) => `${h} घंटे में`,
      inHoursMinutes: (h, m) => `${h} घं ${m} मि में`,
      today: 'आज',
      tomorrow: 'कल',
      slidePillLabel: 'ली गई चिह्नित करने के लिए गोली खिसकाएं',
      takenPrefix: 'ले ली गई',
      setReminderTimes: 'स्मरण-पत्र का समय तय करें',
      viewCarePlan: 'देखभाल योजना देखें',
      noNextMedicine:
        'अगली कोई दवा तय नहीं है। अपनी देखभाल योजना खोलें या अस्पताल से छुट्टी का सारांश जोड़ें।',
      openCarePlan: 'देखभाल योजना खोलें',
      drillTitle: 'रात 2 बजे का अभ्यास',
      drillSub: 'रात के समय शांत देखभाल अभ्यास',
      askTitle: 'जाने से पहले पूछें',
      askSubDefault: 'चिकित्सक से पूछने वाले प्रश्न',
      askSubCount: (n) => `चिकित्सक से पुष्टि के लिए ${n} ${n === 1 ? 'प्रश्न' : 'प्रश्न'}`,
      familyChatTitle: 'परिवार देखभाल संवाद',
      newMessages: (n) => `· ${n} नए`,
      openChat: 'संवाद खोलें',
      chatEmptyHint: 'परिवार के साथ ज़िम्मेदारी सौंपने या देखभाल की जानकारी साझा करें।',
      quickNotePlaceholder: 'संक्षिप्त संदेश लिखें...',
      writeFamilyNote: 'परिवार के लिए संदेश लिखें',
      loadSampleSummary: 'नमूना सारांश देखें',
      todaysTimeline: 'आज की समय-सारणी',
      fullPlan: 'पूरी योजना',
      noStepsYet: 'अभी कोई कार्य नहीं है। आज की समय-सारणी देखने के लिए अस्पताल से छुट्टी का सारांश जोड़ें।',
      showFewer: 'कम दिखाएं',
      showMore: (n) => `${n} और दिखाएं`,
      slotMorning: 'सुबह',
      slotAfternoon: 'दोपहर',
      slotEvening: 'शाम',
      slotAnytime: 'कभी भी',
      slotAsNeeded: 'ज़रूरत पड़ने पर',
    },
    chatDrawer: {
      liveSubtitle: (patientName) => `${patientName} · ताज़ा संदेश और ज़िम्मेदारी सौंपना`,
      defaultSubtitle: 'परिवार के संदेश और ज़िम्मेदारी सौंपना',
      fullView: 'पूरा दृश्य',
      signInTitle: 'परिवार संवाद खोलने के लिए प्रवेश करें',
      signInBody:
        'जुड़े हुए परिवार के देखभालकर्ताओं के साथ दवा, भोजन और ज़िम्मेदारी सौंपने की जानकारी तुरंत साझा करें।',
      signInBtn: 'गूगल से प्रवेश करें',
      linkTitle: 'संवाद शुरू करने के लिए रोगी को जोड़ें',
      linkBody:
        'परिवार संवाद में जुड़ने के लिए देखभाल केंद्र में रोगी द्वारा दिया गया साझा कूट दर्ज करें।',
      openCaregiverHub: 'देखभाल केंद्र खोलें',
    },
  },
};

export interface CarePlanCopy {
  carePlanTitle: string;
  languageLabel: string;
  overviewHeading: string;
  dayByDayHeading: string;
  dayByDaySub: string;
  dayLabel: (n: number) => string;
  showSingleDay: string;
  showAllDays: string;
  checkedOf: (done: number, total: number, pct: number) => string;
  resetDayChecks: string;
  resetAllChecks: string;
  noItemsForDay: string;
  doneLabel: string;
  morning: string;
  afternoon: string;
  evening: string;
  asNeeded: string;
  allDay: string;
  medicinesHeading: string;
  medicinesNote: string;
  howToTake: string;
  durationLabel: string;
  importantNote: string;
  sourceLineLabel: string;
  whenToGetHelpHeading: string;
  whenToGetHelpSub: string;
  callDoctorHeading: string;
  emergencyHeading: string;
  unclearWarningHeading: string;
  restrictionsHeading: string;
  followUpHeading: string;
  whatToBring: string;
  questionsHeading: string;
  questionsSub: string;
  addQuestionPlaceholder: string;
  addBtn: string;
  glossaryHeading: string;
  termCol: string;
  meaningCol: string;
  printBtn: string;
  readAloudDay: string;
  readAloudPlan: string;
  stopReading: string;
  noVoiceAvailable: (langName: string) => string;
  speechUnsupported: string;
  exactValuesNote: string;
  nextQuizHeading: string;
  nextQuizSub: (n: number) => string;
  startQuizBtn: string;
  attachedFile: string;
  dayScheduleNotice: string;
  askDoctorShort: string;
  translatingInstructions: string;
  translationError: string;
  retryTranslation: string;
  translatedNotice: string;
  preparingAudio: string;
  audioError: string;
  reportProblemBtn: string;
  startDrillBtn: string;
  timelineTab: string;
  timelineHeading: string;
  timelineSub: string;
  timelineStartLabel: string;
  timelineClockLabel: string;
  timelineScheduledHeading: string;
  timelinePrnHeading: string;
  timelineUnclearHeading: string;
  timelineCompletedCourseHeading: string;
  timelineFilterAll: string;
  timelineFilterScheduled: string;
  timelineFilterPrn: string;
  timelineIntervalLabel: (hours: number) => string;
  timelineMinSpacingLabel: (hours: number) => string;
  timelineOnceDaily: string;
  timelineTwiceDaily: string;
  timelineThreeDaily: string;
  timelineFourDaily: string;
  timelineSipWindow: string;
  timelineAsNeededFreq: string;
  timelineNowLabel: string;
  timelineCalculatedNote: string;
  timelineNightZone: string;
  timelineMorningZone: string;
  timelineAfternoonZone: string;
  timelineEveningZone: string;
  timelineDetailsShow: string;
  timelineDetailsHide: string;
  timelineCourseEndedNote: (days: number) => string;
  timelineEmpty: string;
  timelineAddToAskBtn: string;
  timelineAddedToAskLabel: string;
}

export const CARE_PLAN_COPY: Record<AppLanguage, CarePlanCopy> = {
  en: {
    carePlanTitle: 'Care Plan',
    languageLabel: 'Language',
    overviewHeading: 'What happened and what matters most',
    dayByDayHeading: 'Day-by-day Care Plan',
    dayByDaySub:
      'Tick each step as you complete it. Medicine names, numbers, and doses stay exactly as written on your summary.',
    dayLabel: (n) => `Day ${n}`,
    showSingleDay: 'One day',
    showAllDays: 'All 7 days',
    checkedOf: (done, total, pct) => `${done} of ${total} checked (${pct}%)`,
    resetDayChecks: 'Reset this day',
    resetAllChecks: 'Reset all days',
    noItemsForDay: 'No scheduled items for this day.',
    doneLabel: 'Done',
    morning: 'Morning',
    afternoon: 'Afternoon',
    evening: 'Evening',
    asNeeded: 'As needed',
    allDay: 'All day',
    medicinesHeading: 'Medicines (exact names & doses)',
    medicinesNote:
      'Always match with the exact labels on your pharmacy bottles. Do not stop or change doses without speaking with your doctor.',
    howToTake: 'How to take it',
    durationLabel: 'How long',
    importantNote: 'Important note',
    sourceLineLabel: 'Source line',
    whenToGetHelpHeading: 'When to get help',
    whenToGetHelpSub:
      'Use this guide to know when to call your doctor or seek emergency care immediately.',
    callDoctorHeading: 'Call your doctor same day',
    emergencyHeading: 'Get emergency care immediately',
    unclearWarningHeading: 'Unclear warning signs — Ask your doctor',
    restrictionsHeading: 'Restrictions, fluids & gentle activity',
    followUpHeading: 'Follow-up visits',
    whatToBring: 'What to bring',
    questionsHeading: 'Ask Before You Leave',
    questionsSub: 'Questions to confirm with your doctor before discharge or at your next visit.',
    addQuestionPlaceholder: 'Write a question...',
    addBtn: 'Add',
    glossaryHeading: 'Hospital terms in plain words',
    termCol: 'Term on paper',
    meaningCol: 'Plain-language meaning',
    printBtn: 'Print Care Plan',
    readAloudDay: 'Read day aloud',
    readAloudPlan: 'Read plan aloud',
    stopReading: 'Stop reading',
    noVoiceAvailable: (langName) =>
      `Could not play ${langName} audio right now. Please try again.`,
    speechUnsupported: 'Read aloud is not supported in this browser.',
    exactValuesNote:
      'Medicine names, numbers, and doses are kept exactly as written so nothing changes.',
    nextQuizHeading: 'Ready to double-check the key points?',
    nextQuizSub: (n) =>
      `Take the short ${n}-question understanding quiz with plain explanations.`,
    startQuizBtn: 'Start Quiz',
    attachedFile: 'Attached file',
    dayScheduleNotice:
      'Showing Day 1 to Day 7. Items with an explicit day count appear only for those days.',
    askDoctorShort: 'Ask your doctor',
    translatingInstructions: 'Translating instructions...',
    translationError: 'Could not translate instructions right now. Showing original text.',
    retryTranslation: 'Try translating again',
    translatedNotice: 'Instructions are translated while keeping medicine names, numbers, and doses exact.',
    preparingAudio: 'Starting voice...',
    audioError: 'Could not generate spoken audio right now. Please try again.',
    reportProblemBtn: 'Report a problem',
    startDrillBtn: 'Try 2 AM Drill',
    timelineTab: 'Timeline',
    timelineHeading: '24-Hour Medication Timeline',
    timelineSub:
      'Exact hourly spacing and frequency icons for daily prescriptions. Tap any time marker to check off a dose.',
    timelineStartLabel: 'First morning dose',
    timelineClockLabel: 'Clock',
    timelineScheduledHeading: 'Scheduled daily prescriptions',
    timelinePrnHeading: 'As-needed medicines · Minimum safe spacing',
    timelineUnclearHeading: 'Timing needs doctor clarification',
    timelineCompletedCourseHeading: 'Course completed before this day',
    timelineFilterAll: 'All',
    timelineFilterScheduled: 'Scheduled',
    timelineFilterPrn: 'As needed',
    timelineIntervalLabel: (hours) => `Every ${hours}h`,
    timelineMinSpacingLabel: (hours) => `At least ${hours}h between doses`,
    timelineOnceDaily: '1x / day · 24h',
    timelineTwiceDaily: '2x / day · Every 12h',
    timelineThreeDaily: '3x / day · Every 8h',
    timelineFourDaily: '4x / day · Every 6h',
    timelineSipWindow: 'Daytime sip window',
    timelineAsNeededFreq: 'Only when needed',
    timelineNowLabel: 'Now',
    timelineCalculatedNote:
      'Clock times are spaced evenly from your chosen morning start time. Confirm any exact meal or clock timings with your doctor or pharmacist.',
    timelineNightZone: 'Night',
    timelineMorningZone: 'Morning',
    timelineAfternoonZone: 'Afternoon',
    timelineEveningZone: 'Evening',
    timelineDetailsShow: 'Details',
    timelineDetailsHide: 'Hide',
    timelineCourseEndedNote: (days) =>
      `Written for ${days} days — course finishes before this day.`,
    timelineEmpty: 'No prescriptions are listed in this discharge summary yet.',
    timelineAddToAskBtn: 'Add to Ask Before You Leave',
    timelineAddedToAskLabel: 'Added to Ask Before You Leave',
  },
  te: {
    carePlanTitle: 'సంరక్షణ ప్రణాళిక',
    languageLabel: 'భాష',
    overviewHeading: 'ఏమి జరిగింది మరియు ఈ వారం ముఖ్యమైనవి',
    dayByDayHeading: 'రోజువారీ సంరక్షణ ప్రణాళిక',
    dayByDaySub:
      'ప్రతి పనిని పూర్తి చేసినప్పుడు గుర్తు పెట్టండి. మందుల పేర్లు, సంఖ్యలు మరియు మోతాదులు ఆసుపత్రి పత్రంలో ఉన్నట్లే మార్చకుండా ఉంచబడ్డాయి.',
    dayLabel: (n) => `రోజు ${n}`,
    showSingleDay: 'ఒక రోజు',
    showAllDays: 'మొత్తం 7 రోజులు',
    checkedOf: (done, total, pct) => `${total} లో ${done} పూర్తయ్యాయి (${pct}%)`,
    resetDayChecks: 'ఈ రోజు గుర్తులు తొలగించండి',
    resetAllChecks: 'అన్ని రోజులు మళ్లీ ప్రారంభించండి',
    noItemsForDay: 'ఈ రోజుకు నిర్ణయించిన అంశాలు లేవు.',
    doneLabel: 'పూర్తయింది',
    morning: 'ఉదయం',
    afternoon: 'మధ్యాహ్నం',
    evening: 'సాయంత్రం',
    asNeeded: 'అవసరమైనప్పుడు',
    allDay: 'రోజంతా',
    medicinesHeading: 'మందులు (అసలు పేర్లు మరియు మోతాదులు)',
    medicinesNote:
      'మీ మందుల బాటిల్‌పై ఉన్న చీటీతో ఎప్పుడూ సరిపోల్చండి. వైద్యుడిని అడగకుండా మోతాదును మార్చవద్దు లేదా ఆపవద్దు.',
    howToTake: 'తీసుకునే విధానం',
    durationLabel: 'ఎన్ని రోజులు',
    importantNote: 'ముఖ్య గమనిక',
    sourceLineLabel: 'మూల వాక్యం',
    whenToGetHelpHeading: 'ఎప్పుడు సహాయం పొందాలి',
    whenToGetHelpSub:
      'వైద్యుడికి ఫోన్ చేయాలో లేదా వెంటనే అత్యవసర చికిత్సకు వెళ్లాలో తెలుసుకోవడానికి దీన్ని చూడండి.',
    callDoctorHeading: 'అదే రోజు వైద్యుడికి కాల్ చేయండి',
    emergencyHeading: 'వెంటనే అత్యవసర చికిత్స పొందండి',
    unclearWarningHeading: 'అస్పష్టమైన హెచ్చరికలు — వైద్యుడిని అడగండి',
    restrictionsHeading: 'నియంత్రణలు, ద్రవాలు మరియు తేలికపాటి కదలిక',
    followUpHeading: 'తదుపరి వైద్య సందర్శనలు',
    whatToBring: 'తీసుకువెళ్లాల్సినవి',
    questionsHeading: 'వెళ్లే ముందు అడగండి',
    questionsSub: 'ఆసుపత్రి నుండి వెళ్లే ముందు లేదా తదుపరి సందర్శనలో వైద్యుడిని అడగాల్సిన ప్రశ్నలు.',
    addQuestionPlaceholder: 'ప్రశ్నను రాయండి...',
    addBtn: 'జోడించు',
    glossaryHeading: 'ఆసుపత్రి పదాల సాధారణ అర్థాలు',
    termCol: 'పత్రంలో ఉన్న పదం',
    meaningCol: 'సాధారణ అర్థం',
    printBtn: 'ముద్రించండి',
    readAloudDay: 'ఈ రోజు వివరాలు వినండి',
    readAloudPlan: 'పూర్తి ప్రణాళిక వినండి',
    stopReading: 'చదవడం ఆపండి',
    noVoiceAvailable: () =>
      'ప్రస్తుతం తెలుగు స్వరం వినిపించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    speechUnsupported: 'ఈ విహారిణిలో చదివి వినిపించే సదుపాయం అందుబాటులో లేదు.',
    exactValuesNote:
      'భద్రత కోసం మందుల పేర్లు, సంఖ్యలు మరియు మోతాదులు అసలు ఉన్నట్లే మార్చకుండా ఉంచబడ్డాయి.',
    nextQuizHeading: 'ముఖ్య విషయాలను మరొకసారి పరిశీలించుకుందామా?',
    nextQuizSub: (n) => `సులభమైన వివరణలతో ${n} ప్రశ్నల చిన్న అవగాహన పరీక్ష రాయండి.`,
    startQuizBtn: 'అవగాహన పరీక్ష ప్రారంభించండి',
    attachedFile: 'జతచేసిన పత్రం',
    dayScheduleNotice:
      'రోజు 1 నుండి రోజు 7 వరకు చూపబడుతోంది. రోజుల సంఖ్య స్పష్టంగా ఉన్న మందులు ఆ రోజుల్లో మాత్రమే కనిపిస్తాయి.',
    askDoctorShort: 'వైద్యుడిని అడగండి',
    translatingInstructions: 'సూచనలను తెలుగులోకి అనువదిస్తున్నాము...',
    translationError: 'ప్రస్తుతం తెలుగులోకి అనువదించలేకపోయాము. అసలు పాఠ్యం చూపబడుతోంది.',
    retryTranslation: 'మళ్లీ అనువదించండి',
    translatedNotice:
      'సూచనలు స్వచ్ఛమైన తెలుగులో అందించబడ్డాయి. భద్రత కోసం మందుల పేర్లు, సంఖ్యలు మరియు మోతాదులు అసలు ఉన్నట్లే ఉంచబడ్డాయి.',
    preparingAudio: 'తెలుగు స్వరం సిద్ధమవుతోంది...',
    audioError: 'ప్రస్తుతం తెలుగు స్వరం వినిపించలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    reportProblemBtn: 'సమస్యను తెలియజేయండి',
    startDrillBtn: 'రాత్రి 2 గంటల అభ్యాసం ప్రయత్నించండి',
    timelineTab: 'సమయ పట్టిక',
    timelineHeading: '24 గంటల మందుల సమయ పట్టిక',
    timelineSub:
      'రోజువారీ మందుల ఖచ్చితమైన గంటల అంతరాలు మరియు వేళలు. పూర్తయిన మోతాదును గుర్తించడానికి సమయంపై నొక్కండి.',
    timelineStartLabel: 'మొదటి ఉదయం మోతాదు',
    timelineClockLabel: 'గడియారం',
    timelineScheduledHeading: 'నిర్ణీత రోజువారీ మందులు',
    timelinePrnHeading: 'అవసరమైనప్పుడు తీసుకునే మందులు · కనీస సురక్షిత విరామం',
    timelineUnclearHeading: 'సమయంపై వైద్యుడి స్పష్టత అవసరం',
    timelineCompletedCourseHeading: 'ఈ రోజుకు ముందే మందుల గడువు పూర్తయింది',
    timelineFilterAll: 'అన్నీ',
    timelineFilterScheduled: 'నిర్ణీత సమయం',
    timelineFilterPrn: 'అవసరమైనప్పుడు',
    timelineIntervalLabel: (hours) => `ప్రతి ${hours} గంటలకు`,
    timelineMinSpacingLabel: (hours) => `మోతాదుల మధ్య కనీసం ${hours} గంటల విరామం`,
    timelineOnceDaily: 'రోజుకు 1 సారి · 24 గంటలకు',
    timelineTwiceDaily: 'రోజుకు 2 సార్లు · ప్రతి 12 గంటలకు',
    timelineThreeDaily: 'రోజుకు 3 సార్లు · ప్రతి 8 గంటలకు',
    timelineFourDaily: 'రోజుకు 4 సార్లు · ప్రతి 6 గంటలకు',
    timelineSipWindow: 'పగటిపూట కొద్దికొద్దిగా తాగండి',
    timelineAsNeededFreq: 'అవసరమైనప్పుడు మాత్రమే',
    timelineNowLabel: 'ఇప్పుడు',
    timelineCalculatedNote:
      'మీరు ఎంచుకున్న ఉదయం సమయం నుండి సమాన గంటల విరామంతో సమయాలు చూపబడ్డాయి. ఖచ్చితమైన భోజన లేదా గడియార సమయాలను వైద్యుడు లేదా ఫార్మసిస్ట్‌తో నిర్ధారించండి.',
    timelineNightZone: 'రాత్రి',
    timelineMorningZone: 'ఉదయం',
    timelineAfternoonZone: 'మధ్యాహ్నం',
    timelineEveningZone: 'సాయంత్రం',
    timelineDetailsShow: 'వివరాలు',
    timelineDetailsHide: 'దాచు',
    timelineCourseEndedNote: (days) =>
      `${days} రోజులకు మాత్రమే రాశారు — ఈ రోజుకు ముందే పూర్తవుతుంది.`,
    timelineEmpty: 'ఈ ఆసుపత్రి విడుదల పత్రంలో మందులు ఇంకా నమోదు కాలేదు.',
    timelineAddToAskBtn: 'వెళ్లే ముందు అడగండి జాబితాలో చేర్చండి',
    timelineAddedToAskLabel: 'జాబితాలో చేర్చబడింది',
  },
  hi: {
    carePlanTitle: 'देखभाल योजना',
    languageLabel: 'भाषा',
    overviewHeading: 'क्या हुआ और इस सप्ताह सबसे ज़रूरी बातें',
    dayByDayHeading: 'दिन-प्रतिदिन की देखभाल योजना',
    dayByDaySub:
      'हर काम पूरा होने पर चिह्न लगाएं। दवाओं के नाम, संख्याएँ और खुराक बिल्कुल वैसे ही रखे गए हैं जैसे अस्पताल के कागज़ में लिखे हैं।',
    dayLabel: (n) => `दिन ${n}`,
    showSingleDay: 'एक दिन',
    showAllDays: 'सभी 7 दिन',
    checkedOf: (done, total, pct) => `${total} में से ${done} पूरे (${pct}%)`,
    resetDayChecks: 'इस दिन के चिह्न हटाएं',
    resetAllChecks: 'सभी दिन पुनः शुरू करें',
    noItemsForDay: 'इस दिन के लिए कोई तय कार्य नहीं है।',
    doneLabel: 'पूरा हुआ',
    morning: 'सुबह',
    afternoon: 'दोपहर',
    evening: 'शाम',
    asNeeded: 'ज़रूरत पड़ने पर',
    allDay: 'पूरा दिन',
    medicinesHeading: 'दवाएं (बिल्कुल वही नाम व खुराक)',
    medicinesNote:
      'हमेशा अपनी दवा की बोतल की पर्ची से मिलाएं। चिकित्सक से पूछे बिना दवा बंद न करें या खुराक न बदलें।',
    howToTake: 'कैसे लें',
    durationLabel: 'कितने दिन',
    importantNote: 'महत्वपूर्ण बात',
    sourceLineLabel: 'मूल पंक्ति',
    whenToGetHelpHeading: 'मदद कब लें',
    whenToGetHelpSub:
      'यह जानने के लिए देखें कि कब चिकित्सक को कॉल करना है और कब तुरंत आपातकालीन देखभाल लेनी है।',
    callDoctorHeading: 'उसी दिन चिकित्सक को कॉल करें',
    emergencyHeading: 'तुरंत आपातकालीन देखभाल लें',
    unclearWarningHeading: 'अस्पष्ट चेतावनी संकेत — चिकित्सक से पूछें',
    restrictionsHeading: 'पाबंदियाँ, तरल पदार्थ और हल्की गतिविधि',
    followUpHeading: 'अगली चिकित्सक भेंट',
    whatToBring: 'साथ क्या ले जाएं',
    questionsHeading: 'जाने से पहले पूछें',
    questionsSub: 'अस्पताल से जाने से पहले या अगली मुलाकात में चिकित्सक से पूछने वाले प्रश्न।',
    addQuestionPlaceholder: 'प्रश्न लिखें...',
    addBtn: 'जोड़ें',
    glossaryHeading: 'अस्पताल के शब्दों का सरल अर्थ',
    termCol: 'कागज़ पर शब्द',
    meaningCol: 'सरल अर्थ',
    printBtn: 'योजना छापें',
    readAloudDay: 'आज की योजना बोलकर सुनाएं',
    readAloudPlan: 'पूरी योजना बोलकर सुनाएं',
    stopReading: 'पढ़ना बंद करें',
    noVoiceAvailable: () =>
      'अभी हिन्दी आवाज़ नहीं सुनाई जा सकी। कृपया फिर से प्रयास करें।',
    speechUnsupported: 'इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है।',
    exactValuesNote:
      'सुरक्षा के लिए दवाओं के नाम, संख्याएँ और खुराक बिल्कुल वैसे ही रखे गए हैं जैसे लिखे थे।',
    nextQuizHeading: 'क्या मुख्य बातें दोहराना चाहेंगे?',
    nextQuizSub: (n) => `सरल समझ के साथ ${n} प्रश्नों की छोटी समझ जाँच दें।`,
    startQuizBtn: 'समझ जाँच शुरू करें',
    attachedFile: 'संलग्न दस्तावेज़',
    dayScheduleNotice:
      'दिन 1 से दिन 7 तक दिखाया जा रहा है। जिन दवाओं में स्पष्ट दिन लिखे हैं, वे केवल उन्हीं दिनों में दिखती हैं।',
    askDoctorShort: 'चिकित्सक से पूछें',
    translatingInstructions: 'निर्देशों का हिन्दी में अनुवाद हो रहा है...',
    translationError: 'अभी हिन्दी में अनुवाद नहीं हो सका। मूल निर्देश दिखाए जा रहे हैं।',
    retryTranslation: 'फिर से अनुवाद करें',
    translatedNotice:
      'निर्देश सरल हिन्दी में दिखाए जा रहे हैं। सुरक्षा के लिए दवाओं के नाम, संख्याएँ और खुराक बिल्कुल वैसे ही रखे गए हैं।',
    preparingAudio: 'हिन्दी आवाज़ तैयार हो रही है...',
    audioError: 'अभी हिन्दी आवाज़ नहीं चला सके। कृपया फिर से प्रयास करें।',
    reportProblemBtn: 'समस्या की सूचना दें',
    startDrillBtn: 'रात 2 बजे का अभ्यास आज़माएं',
    timelineTab: 'समय-सारणी',
    timelineHeading: '24 घंटे की दवा समय-सारणी',
    timelineSub:
      'दैनिक दवाओं के सटीक घंटे के अंतराल और समय। खुराक पूरी होने पर समय के निशान पर टैप करें।',
    timelineStartLabel: 'सुबह की पहली खुराक',
    timelineClockLabel: 'घड़ी',
    timelineScheduledHeading: 'निर्धारित दैनिक दवाएं',
    timelinePrnHeading: 'ज़रूरत पड़ने पर दवाएं · न्यूनतम सुरक्षित अंतराल',
    timelineUnclearHeading: 'समय के लिए चिकित्सक से पुष्टि ज़रूरी',
    timelineCompletedCourseHeading: 'इस दिन से पहले दवा की अवधि पूरी हो गई',
    timelineFilterAll: 'सभी',
    timelineFilterScheduled: 'निर्धारित',
    timelineFilterPrn: 'ज़रूरत पड़ने पर',
    timelineIntervalLabel: (hours) => `हर ${hours} घंटे`,
    timelineMinSpacingLabel: (hours) => `खुराकों के बीच कम से कम ${hours} घंटे का अंतराल`,
    timelineOnceDaily: 'दिन में 1 बार · 24 घंटे',
    timelineTwiceDaily: 'दिन में 2 बार · हर 12 घंटे',
    timelineThreeDaily: 'दिन में 3 बार · हर 8 घंटे',
    timelineFourDaily: 'दिन में 4 बार · हर 6 घंटे',
    timelineSipWindow: 'दिन भर थोड़ा-थोड़ा पिएँ',
    timelineAsNeededFreq: 'केवल ज़रूरत पड़ने पर',
    timelineNowLabel: 'अभी',
    timelineCalculatedNote:
      'समय आपके चुने हुए सुबह के समय से बराबर अंतराल पर दिखाए गए हैं। सटीक समय या भोजन के निर्देश अपने चिकित्सक या औषधालय से पक्का करें।',
    timelineNightZone: 'रात',
    timelineMorningZone: 'सुबह',
    timelineAfternoonZone: 'दोपहर',
    timelineEveningZone: 'शाम',
    timelineDetailsShow: 'विवरण',
    timelineDetailsHide: 'छुपाएं',
    timelineCourseEndedNote: (days) =>
      `${days} दिनों के लिए लिखी गई — इस दिन से पहले पूरी हो जाती है।`,
    timelineEmpty: 'इस अस्पताल से छुट्टी के सारांश में अभी कोई दवा दर्ज नहीं है।',
    timelineAddToAskBtn: 'जाने से पहले पूछें सूची में जोड़ें',
    timelineAddedToAskLabel: 'सूची में जोड़ा गया',
  },
};
