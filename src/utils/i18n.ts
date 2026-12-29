export type AppLanguage = 'en' | 'te' | 'hi';

export const LANGUAGE_OPTIONS: Array<{
  id: AppLanguage;
  nativeLabel: string;
  englishName: string;
  bcp47: string;
}> = [
  { id: 'en', nativeLabel: 'English', englishName: 'English', bcp47: 'en' },
  { id: 'te', nativeLabel: 'తెలుగు', englishName: 'Telugu', bcp47: 'te' },
  { id: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi', bcp47: 'hi' },
];

export interface GlobalVoiceCopy {
  languageLabel: string;
  readPageLabel: string;
  stopReadingLabel: string;
  startingAudioLabel: string;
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
    startingAudioLabel: 'Starting audio...',
    readNoteLabel: 'Listen to note',
    signInForVoice: (langName) =>
      `Sign in for instant ${langName} voice, or install a ${langName} voice in your device settings.`,
    noVoiceAvailable: (langName) =>
      `Your device does not have a ${langName} voice installed for Read Aloud.`,
    speechUnsupported: 'Read Aloud is not supported in this browser.',
    audioError: 'Could not generate spoken audio right now. Please try again.',
    familyChatLabel: 'Family Chat',
  },
  te: {
    languageLabel: 'భాష',
    readPageLabel: 'పేజీని చదివి వినిపించండి',
    stopReadingLabel: 'చదవడం ఆపండి',
    startingAudioLabel: 'తెలుగు ఆడియో సిద్ధమవుతోంది...',
    readNoteLabel: 'నోట్ వినండి',
    signInForVoice: () =>
      'వెంటనే తెలుగు ఆడియో వినడానికి సైన్ ఇన్ చేయండి లేదా పరికర సెట్టింగ్‌లలో తెలుగు వాయిస్ ఇన్‌స్టాల్ చేయండి.',
    noVoiceAvailable: () =>
      'ఈ పరికరంలో తెలుగు వాయిస్ అందుబాటులో లేదు. Read Aloud కోసం పరికర సెట్టింగ్‌లలో తెలుగు వాయిస్ ఇన్‌స్టాల్ చేయండి.',
    speechUnsupported: 'ఈ బ్రౌజర్‌లో Read Aloud అందుబాటులో లేదు.',
    audioError: 'ప్రస్తుతం తెలుగు ఆడియో ప్లే చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    familyChatLabel: 'కుటుంబ చాట్',
  },
  hi: {
    languageLabel: 'भाषा',
    readPageLabel: 'पेज बोलकर सुनाएं',
    stopReadingLabel: 'पढ़ना बंद करें',
    startingAudioLabel: 'हिन्दी ऑडियो तैयार हो रहा है...',
    readNoteLabel: 'नोट सुनें',
    signInForVoice: () =>
      'तुरंत हिन्दी ऑडियो सुनने के लिए साइन इन करें या डिवाइस सेटिंग्स में हिन्दी वॉइस इंस्टॉल करें।',
    noVoiceAvailable: () =>
      'आपके डिवाइस में हिन्दी वॉइस उपलब्ध नहीं है। Read Aloud के लिए डिवाइस सेटिंग्स में हिन्दी वॉइस इंस्टॉल करें।',
    speechUnsupported: 'इस ब्राउज़र में Read Aloud समर्थित नहीं है।',
    audioError: 'अभी हिन्दी ऑडियो नहीं चला सके। कृपया फिर से प्रयास करें।',
    familyChatLabel: 'फ़ैमिली चैट',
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
      `Your device does not have a ${langName} voice installed for Read Aloud.`,
    speechUnsupported: 'Read Aloud is not supported in this browser.',
    exactValuesNote:
      'Medicine names, numbers, and doses are kept exactly as written in English so nothing changes.',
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
    preparingAudio: 'Preparing audio...',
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
    timelinePrnHeading: 'As-needed medicines (PRN) · Minimum safe spacing',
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
    carePlanTitle: 'సంరక్షణ ప్రణాళిక (Care Plan)',
    languageLabel: 'భాష',
    overviewHeading: 'ఏమి జరిగింది మరియు ఈ వారం ముఖ్యమైనవి',
    dayByDayHeading: 'రోజువారీ సంరక్షణ ప్రణాళిక',
    dayByDaySub:
      'ప్రతి పనిని పూర్తి చేసినప్పుడు టిక్ పెట్టండి. మందుల పేర్లు, సంఖ్యలు మరియు మోతాదులు సారాంశంలో ఉన్నట్లే మార్చకుండా ఉంచబడ్డాయి.',
    dayLabel: (n) => `రోజు ${n}`,
    showSingleDay: 'ఒక రోజు',
    showAllDays: 'మొత్తం 7 రోజులు',
    checkedOf: (done, total, pct) => `${total} లో ${done} పూర్తయ్యాయి (${pct}%)`,
    resetDayChecks: 'ఈ రోజు టిక్‌లు తొలగించండి',
    resetAllChecks: 'అన్ని రోజులు రీసెట్',
    noItemsForDay: 'ఈ రోజుకు షెడ్యూల్ చేసిన అంశాలు లేవు.',
    doneLabel: 'పూర్తయింది',
    morning: 'ఉదయం',
    afternoon: 'మధ్యాహ్నం',
    evening: 'సాయంత్రం',
    asNeeded: 'అవసరమైనప్పుడు',
    allDay: 'రోజంతా',
    medicinesHeading: 'మందులు (సారాంశంలో ఉన్న పేర్లు & మోతాదులు)',
    medicinesNote:
      'మీ ఫార్మసీ బాటిల్ లేబుల్‌తో ఎప్పుడూ సరిపోల్చండి. డాక్టర్‌ను అడగకుండా మోతాదును మార్చవద్దు లేదా ఆపవద్దు.',
    howToTake: 'తీసుకునే విధానం',
    durationLabel: 'ఎన్ని రోజులు',
    importantNote: 'ముఖ్య గమనిక',
    sourceLineLabel: 'మూల వాక్యం (Source line)',
    whenToGetHelpHeading: 'ఎప్పుడు సహాయం పొందాలి',
    whenToGetHelpSub:
      'డాక్టర్‌కు ఫోన్ చేయాలో లేదా వెంటనే అత్యవసర చికిత్సకు వెళ్లాలో తెలుసుకోవడానికి దీన్ని చూడండి.',
    callDoctorHeading: 'అదే రోజు డాక్టర్‌కు కాల్ చేయండి',
    emergencyHeading: 'వెంటనే అత్యవసర చికిత్స పొందండి',
    unclearWarningHeading: 'అస్పష్టమైన హెచ్చరికలు — వైద్యుడిని అడగండి',
    restrictionsHeading: 'నియంత్రణలు, ద్రవాలు & తేలికపాటి కదలిక',
    followUpHeading: 'తదుపరి డాక్టర్ సందర్శనలు',
    whatToBring: 'తీసుకువెళ్లాల్సినవి',
    questionsHeading: 'వెళ్లే ముందు అడగండి (Ask Before You Leave)',
    questionsSub: 'ఆసుపత్రి నుండి వెళ్లే ముందు లేదా తదుపరి సందర్శనలో డాక్టర్‌ను అడగాల్సిన ప్రశ్నలు.',
    addQuestionPlaceholder: 'ప్రశ్నను రాయండి...',
    addBtn: 'జోడించు',
    glossaryHeading: 'ఆసుపత్రి పదాల సాధారణ అర్థాలు',
    termCol: 'కాగితంపై ఉన్న పదం',
    meaningCol: 'సాధారణ అర్థం',
    printBtn: 'ప్రింట్ చేయండి',
    readAloudDay: 'ఈ రోజు చదివి వినిపించండి',
    readAloudPlan: 'ప్లాన్ చదివి వినిపించండి',
    stopReading: 'చదవడం ఆపండి',
    noVoiceAvailable: () =>
      'ఈ పరికరంలో తెలుగు (Telugu) వాయిస్ అందుబాటులో లేదు. Read Aloud కోసం దయచేసి పరికర సెట్టింగ్‌లలో తెలుగు వాయిస్‌ను ఇన్‌స్టాల్ చేయండి.',
    speechUnsupported: 'ఈ బ్రౌజర్‌లో Read Aloud అందుబాటులో లేదు.',
    exactValuesNote:
      'భద్రత కోసం మందుల పేర్లు, సంఖ్యలు మరియు మోతాదులు అసలు ఉన్నట్లే (మార్చకుండా) ఉంచబడ్డాయి.',
    nextQuizHeading: 'ముఖ్య విషయాలను మరొకసారి చెక్ చేసుకుందామా?',
    nextQuizSub: (n) =>
      `సులభమైన వివరణలతో ${n} ప్రశ్నల చిన్న క్విజ్ రాయండి.`,
    startQuizBtn: 'క్విజ్ ప్రారంభించండి',
    attachedFile: 'జోడించిన ఫైల్',
    dayScheduleNotice:
      'రోజు 1 నుండి రోజు 7 వరకు చూపబడుతోంది. రోజుల సంఖ్య స్పష్టంగా ఉన్న మందులు ఆ రోజుల్లో మాత్రమే చూపించబడతాయి.',
    askDoctorShort: 'వైద్యుడిని అడగండి',
    translatingInstructions: 'సూచనలను తెలుగులోకి అనువదిస్తున్నాము...',
    translationError: 'ప్రస్తుతం తెలుగులోకి అనువదించలేకపోయాము. అసలు ఆంగ్ల పాఠ్యం చూపబడుతోంది.',
    retryTranslation: 'మళ్లీ అనువదించండి',
    translatedNotice: 'సూచనలు తెలుగులో ఇవ్వబడ్డాయి. భద్రత కోసం మందుల పేర్లు, సంఖ్యలు మరియు మోతాదులు మార్చకుండా అసలు ఉన్నట్లే ఉంచబడ్డాయి.',
    preparingAudio: 'తెలుగు ఆడియో సిద్ధమవుతోంది...',
    audioError: 'ప్రస్తుతం తెలుగు ఆడియోను ప్లే చేయలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
    reportProblemBtn: 'సమస్యను తెలియజేయండి',
    startDrillBtn: '2 AM Drill ప్రయత్నించండి',
    timelineTab: 'టైమ్‌లైన్',
    timelineHeading: '24-గంటల మందుల టైమ్‌లైన్',
    timelineSub:
      'రోజువారీ మందుల ఖచ్చితమైన గంటల అంతరాలు మరియు ఫ్రీక్వెన్సీ చిహ్నాలు. పూర్తయిన మోతాదును టిక్ చేయడానికి సమయంపై నొక్కండి.',
    timelineStartLabel: 'మొదటి ఉదయం మోతాదు',
    timelineClockLabel: 'గడియారం',
    timelineScheduledHeading: 'నిర్ణీత రోజువారీ మందులు',
    timelinePrnHeading: 'అవసరమైనప్పుడు తీసుకునే మందులు (PRN) · కనీస విరామం',
    timelineUnclearHeading: 'సమయంపై డాక్టర్ స్పష్టత అవసరం',
    timelineCompletedCourseHeading: 'ఈ రోజుకు ముందే కోర్సు పూర్తయింది',
    timelineFilterAll: 'అన్నీ',
    timelineFilterScheduled: 'నిర్ణీత సమయం',
    timelineFilterPrn: 'అవసరమైనప్పుడు',
    timelineIntervalLabel: (hours) => `ప్రతి ${hours} గంటలకు`,
    timelineMinSpacingLabel: (hours) => `మోతాదుల మధ్య కనీసం ${hours} గంటల విరామం`,
    timelineOnceDaily: 'రోజుకు 1 సారి · 24h',
    timelineTwiceDaily: 'రోజుకు 2 సార్లు · ప్రతి 12h',
    timelineThreeDaily: 'రోజుకు 3 సార్లు · ప్రతి 8h',
    timelineFourDaily: 'రోజుకు 4 సార్లు · ప్రతి 6h',
    timelineSipWindow: 'పగటిపూట కొద్దికొద్దిగా తాగండి',
    timelineAsNeededFreq: 'అవసరమైనప్పుడు మాత్రమే',
    timelineNowLabel: 'ఇప్పుడు',
    timelineCalculatedNote:
      'మీరు ఎంచుకున్న ఉదయం సమయం నుండి సమాన గంటల విరామంతో సమయాలు చూపబడ్డాయి. ఖచ్చితమైన భోజన లేదా గడియార సమయాలను డాక్టర్ లేదా ఫార్మసిస్ట్‌తో నిర్ధారించండి.',
    timelineNightZone: 'రాత్రి',
    timelineMorningZone: 'ఉదయం',
    timelineAfternoonZone: 'మధ్యాహ్నం',
    timelineEveningZone: 'సాయంత్రం',
    timelineDetailsShow: 'వివరాలు',
    timelineDetailsHide: 'దాచు',
    timelineCourseEndedNote: (days) =>
      `${days} రోజులకు మాత్రమే రాశారు — ఈ రోజుకు ముందే పూర్తవుతుంది.`,
    timelineEmpty: 'ఈ డిశ్చార్జ్ సారాంశంలో మందులు ఇంకా నమోదు కాలేదు.',
    timelineAddToAskBtn: 'వెళ్లే ముందు అడగండి జాబితాలో చేర్చండి',
    timelineAddedToAskLabel: 'జాబితాలో చేర్చబడింది',
  },
  hi: {
    carePlanTitle: 'देखभाल योजना (Care Plan)',
    languageLabel: 'भाषा',
    overviewHeading: 'क्या हुआ और सबसे ज़रूरी बातें',
    dayByDayHeading: 'दिन-प्रतिदिन की देखभाल योजना',
    dayByDaySub:
      'हर काम पूरा होने पर टिक लगाएं। दवाओं के नाम, संख्याएँ और खुराक बिल्कुल वैसे ही रखे गए हैं जैसे सारांश में लिखे हैं।',
    dayLabel: (n) => `दिन ${n}`,
    showSingleDay: 'एक दिन',
    showAllDays: 'सभी 7 दिन',
    checkedOf: (done, total, pct) => `${total} में से ${done} पूरे (${pct}%)`,
    resetDayChecks: 'इस दिन के टिक हटाएं',
    resetAllChecks: 'सभी दिन रीसेट करें',
    noItemsForDay: 'इस दिन के लिए कोई तय कार्य नहीं है।',
    doneLabel: 'पूरा हुआ',
    morning: 'सुबह',
    afternoon: 'दोपहर',
    evening: 'शाम',
    asNeeded: 'जरूरत पड़ने पर',
    allDay: 'पूरा दिन',
    medicinesHeading: 'दवाएं (बिल्कुल वही नाम व खुराक)',
    medicinesNote:
      'हमेशा अपनी फ़ार्मेसी की बोतल के लेबल से मिलाएं। डॉक्टर से पूछे बिना दवा बंद न करें या खुराक न बदलें।',
    howToTake: 'कैसे लें',
    durationLabel: 'कितने दिन',
    importantNote: 'महत्वपूर्ण नोट',
    sourceLineLabel: 'मूल पंक्ति (Source line)',
    whenToGetHelpHeading: 'मदद कब लें',
    whenToGetHelpSub:
      'यह जानने के लिए देखें कि कब डॉक्टर को कॉल करना है और कब तुरंत आपातकालीन देखभाल लेनी है।',
    callDoctorHeading: 'उसी दिन डॉक्टर को कॉल करें',
    emergencyHeading: 'तुरंत आपातकालीन देखभाल लें',
    unclearWarningHeading: 'अस्पष्ट चेतावनी संकेत — डॉक्टर से पूछें',
    restrictionsHeading: 'पाबंदियाँ, तरल पदार्थ और हल्की गतिविधि',
    followUpHeading: 'अगली डॉक्टर विज़िट',
    whatToBring: 'साथ क्या ले जाएं',
    questionsHeading: 'जाने से पहले पूछें (Ask Before You Leave)',
    questionsSub: 'अस्पताल से जाने से पहले या अगली मुलाकात में डॉक्टर से पूछने वाले प्रश्न।',
    addQuestionPlaceholder: 'प्रश्न लिखें...',
    addBtn: 'जोड़ें',
    glossaryHeading: 'अस्पताल के शब्दों का आसान अर्थ',
    termCol: 'कागज़ पर शब्द',
    meaningCol: 'आसान अर्थ',
    printBtn: 'प्रिंट करें',
    readAloudDay: 'आज का प्लान बोलकर सुनाएं',
    readAloudPlan: 'पूरा प्लान बोलकर सुनाएं',
    stopReading: 'पढ़ना बंद करें',
    noVoiceAvailable: () =>
      'आपके डिवाइस में हिन्दी (Hindi) वॉइस उपलब्ध नहीं है। Read Aloud के लिए कृपया डिवाइस सेटिंग्स में हिन्दी वॉइस इंस्टॉल करें।',
    speechUnsupported: 'इस ब्राउज़र में Read Aloud समर्थित नहीं है।',
    exactValuesNote:
      'सुरक्षा के लिए दवाओं के नाम, संख्याएँ और खुराक बिल्कुल वैसे ही रखे गए हैं जैसे लिखे थे।',
    nextQuizHeading: 'क्या मुख्य बातें दोहराना चाहेंगे?',
    nextQuizSub: (n) => `आसान समझ के साथ ${n} प्रश्नों की छोटी क्विज़ दें।`,
    startQuizBtn: 'क्विज़ शुरू करें',
    attachedFile: 'संलग्न फ़ाइल',
    dayScheduleNotice:
      'दिन 1 से दिन 7 तक दिखाया जा रहा है। जिन दवाओं में स्पष्ट दिन लिखे हैं, वे केवल उन्हीं दिनों में दिखती हैं।',
    askDoctorShort: 'डॉक्टर से पूछें',
    translatingInstructions: 'निर्देशों का हिन्दी में अनुवाद हो रहा है...',
    translationError: 'अभी हिन्दी में अनुवाद नहीं हो सका। मूल अंग्रेज़ी निर्देश दिखाए जा रहे हैं।',
    retryTranslation: 'फिर से अनुवाद करें',
    translatedNotice: 'निर्देश सरल हिन्दी में दिखाए जा रहे हैं। सुरक्षा के लिए दवाओं के नाम, संख्याएँ और खुराक बिल्कुल वैसे ही रखे गए हैं।',
    preparingAudio: 'हिन्दी ऑडियो तैयार हो रहा है...',
    audioError: 'अभी हिन्दी ऑडियो नहीं चला सके। कृपया फिर से प्रयास करें।',
    reportProblemBtn: 'समस्या की सूचना दें',
    startDrillBtn: '2 AM Drill आज़माएं',
    timelineTab: 'टाइमलाइन',
    timelineHeading: '24-घंटे की दवा टाइमलाइन',
    timelineSub:
      'दैनिक दवाओं के सटीक घंटे के अंतराल और फ़्रीक्वेंसी आइकन। खुराक पूरी होने पर समय के निशान पर टैप करें।',
    timelineStartLabel: 'पहली सुबह की खुराक',
    timelineClockLabel: 'घड़ी',
    timelineScheduledHeading: 'निर्धारित दैनिक दवाएं',
    timelinePrnHeading: 'जरूरत पड़ने पर दवाएं (PRN) · न्यूनतम सुरक्षित अंतराल',
    timelineUnclearHeading: 'समय के लिए डॉक्टर से पुष्टि ज़रूरी',
    timelineCompletedCourseHeading: 'इस दिन से पहले कोर्स पूरा हो गया',
    timelineFilterAll: 'सभी',
    timelineFilterScheduled: 'निर्धारित',
    timelineFilterPrn: 'जरूरत पड़ने पर',
    timelineIntervalLabel: (hours) => `हर ${hours} घंटे`,
    timelineMinSpacingLabel: (hours) => `खुराकों के बीच कम से कम ${hours} घंटे का अंतराल`,
    timelineOnceDaily: 'दिन में 1 बार · 24h',
    timelineTwiceDaily: 'दिन में 2 बार · हर 12h',
    timelineThreeDaily: 'दिन में 3 बार · हर 8h',
    timelineFourDaily: 'दिन में 4 बार · हर 6h',
    timelineSipWindow: 'दिन भर थोड़ा-थोड़ा पिएं',
    timelineAsNeededFreq: 'केवल जरूरत पड़ने पर',
    timelineNowLabel: 'अभी',
    timelineCalculatedNote:
      'समय आपके चुने हुए सुबह के समय से बराबर अंतराल पर दिखाए गए हैं। सटीक समय या भोजन के निर्देश अपने डॉक्टर या फ़ार्मासिस्ट से पक्का करें।',
    timelineNightZone: 'रात',
    timelineMorningZone: 'सुबह',
    timelineAfternoonZone: 'दोपहर',
    timelineEveningZone: 'शाम',
    timelineDetailsShow: 'विवरण',
    timelineDetailsHide: 'छुपाएं',
    timelineCourseEndedNote: (days) =>
      `${days} दिनों के लिए लिखी गई — इस दिन से पहले पूरी हो जाती है।`,
    timelineEmpty: 'इस डिस्चार्ज सारांश में अभी कोई दवा दर्ज नहीं है।',
    timelineAddToAskBtn: 'जाने से पहले पूछें सूची में जोड़ें',
    timelineAddedToAskLabel: 'सूची में जोड़ा गया',
  },
};
