import type { AskBeforeLeavingCategory } from '../types/gharcare';
import type { AppLanguage } from './i18n';

export const PRACTICE_ONLY_EXACT = 'Practice only. In a real emergency call 108.';
export const ASK_BEFORE_LEAVING_EXACT = 'Ask your doctor before leaving.';
export const FINAL_CARE_DISCLAIMER_EXACT =
  "GharCare explains the doctor's instructions. It does not diagnose, prescribe or replace professional medical care.";

export interface DrillCopy {
  pageTitle: string;
  pageSubtitle: (patientName: string) => string;
  practiceBannerExact: string;
  practiceBannerLocalized: string;
  finalCareDisclaimerExact: string;
  finalCareDisclaimerLocalized: string;
  call108: string;
  languageLabel: string;
  quizSwitchLabel: string;
  drillSwitchLabel: string;
  viewDrillTab: string;
  viewAskListTab: (unresolvedCount: number) => string;
  clockBadge: string;
  situationProgress: (current: number, total: number) => string;
  topicWarning: string;
  topicMedicine: string;
  topicGap: string;
  choicesLabel: string;
  checkAnswerBtn: string;
  nextSituationBtn: string;
  seeReadinessBtn: string;
  understoodHeading: string;
  needsPracticeHeading: string;
  needsClarificationHeading: string;
  correctActionLabel: string;
  whyAppliesLabel: string;
  askBeforeLeavingExact: string;
  askBeforeLeavingLocalized: string;
  sourceLineOriginalLabel: string;
  sourceLineTranslatedLabel: string;
  noSourceLineWritten: string;
  addedToAskListNote: string;
  alreadyInAskListNote: string;
  translationUnavailableFlag: string;
  flagForClarificationBtn: string;
  flaggedForClarificationDone: string;
  translatingNote: string;
  translationErrorNote: string;
  retryTranslationBtn: string;
  missingDocTitle: string;
  missingDocDescription: string;
  emptyItemsTitle: string;
  emptyItemsDescription: string;
  goToUploadBtn: string;
  resumedSessionNote: string;
  // Readiness Summary (Section 6 — no safety percentage, no "medically ready" claim)
  readinessLabel: string;
  readinessTitle: string;
  readinessSubtitle: string;
  metricAttempted: string;
  metricCorrect: string;
  metricIncorrect: string;
  metricUnresolved: string;
  metricClarificationTotal: string;
  statusUnderstood: string;
  statusNeedsPractice: string;
  statusNeedsClarification: string;
  understoodMedicinesHeading: string;
  understoodMedicinesEmpty: string;
  understoodWarningsHeading: string;
  understoodWarningsEmpty: string;
  situationBreakdownHeading: string;
  unresolvedReminderTitle: string;
  unresolvedReminderBody: (count: number) => string;
  retakeDrillBtn: string;
  backToCarePlanBtn: string;
  // Dedicated Ask Before You Leave list (Section 5)
  askListHeading: string;
  askListSubtitle: string;
  askListUnresolvedHeading: (count: number) => string;
  askListClarifiedHeading: (count: number) => string;
  askListEmpty: string;
  askListAddPlaceholder: string;
  askListAddBtn: string;
  markClarifiedTrigger: string;
  clarifyConfirmPrompt: string;
  clarifyNotePlaceholder: string;
  clarifyConfirmCheckbox: string;
  clarifySaveBtn: string;
  clarifyCancelBtn: string;
  clarifiedByLabel: (name: string) => string;
  clarifiedNoteLabel: string;
  categoryLabels: Record<AskBeforeLeavingCategory, string>;
  // Scenario prompts & grounded explanations
  warningScenarioPrompt: (symptom: string) => string;
  warningMissingPrompt: (symptom: string) => string;
  medClearAsNeededPrompt: (medName: string) => string;
  medClearScheduledPrompt: (medName: string) => string;
  medMissingPrompt: (medName: string, dose: string) => string;
  noWarningsGapPrompt: string;
  noMedicinesGapPrompt: string;
  generalNightGapPrompt: string;
  explainWarningClear: (symptom: string, action: string) => string;
  explainWarningMissing: (symptom: string) => string;
  explainMedicineClear: (medName: string, dose: string, timing: string) => string;
  explainMedicineMissing: (medName: string) => string;
  explainGapMissing: string;
  // Safe non-medical distractors
  wrongWaitMorning: string;
  wrongWaitNextVisit: string;
  wrongIgnoreSleep: string;
  wrongIgnoreWeek: string;
  wrongDoubleDose: string;
  wrongStopMedicine: (medName: string) => string;
  wrongGuessDose: string;
  wrongGuessAction: string;
  wrongAssumeNoRisk: string;
  // Persistent Ask Before You Leave question templates
  askQuestionWarningMissing: (symptom: string) => string;
  askQuestionMedMissing: (medName: string, dose: string, timing: string) => string;
  askQuestionNoWarnings: string;
  askQuestionNoMedicines: string;
  askQuestionGeneralNightGap: string;
  askQuestionTranslationUnclear: (label: string) => string;
}

export const DRILL_COPY: Record<AppLanguage, DrillCopy> = {
  en: {
    pageTitle: '2 AM Drill',
    pageSubtitle: (patientName) =>
      `Night-time practice using only confirmed discharge instructions for ${patientName}.`,
    practiceBannerExact: PRACTICE_ONLY_EXACT,
    practiceBannerLocalized: '',
    finalCareDisclaimerExact: FINAL_CARE_DISCLAIMER_EXACT,
    finalCareDisclaimerLocalized: '',
    call108: 'Call 108',
    languageLabel: 'Language',
    quizSwitchLabel: 'Check Quiz',
    drillSwitchLabel: '2 AM Drill',
    viewDrillTab: 'Practice (3 situations)',
    viewAskListTab: (count) =>
      count > 0 ? `Ask Before You Leave (${count})` : 'Ask Before You Leave',
    clockBadge: '2:00 AM',
    situationProgress: (current, total) => `Situation ${current} of ${total}`,
    topicWarning: 'Written warning sign',
    topicMedicine: 'Prescribed medicine',
    topicGap: 'Unclear or missing on paper',
    choicesLabel: 'Choose an answer',
    checkAnswerBtn: 'Submit answer',
    nextSituationBtn: 'Next situation',
    seeReadinessBtn: 'View readiness report',
    understoodHeading: 'Understood — matches the written discharge instruction',
    needsPracticeHeading: 'Needs practice — here is what the discharge paper says',
    needsClarificationHeading: 'Needs doctor clarification — not written on the paper',
    correctActionLabel: 'Confirmed instruction',
    whyAppliesLabel: 'Why this applies',
    askBeforeLeavingExact: ASK_BEFORE_LEAVING_EXACT,
    askBeforeLeavingLocalized: '',
    sourceLineOriginalLabel: 'Exact source line on paper',
    sourceLineTranslatedLabel: 'Plain-language translation',
    noSourceLineWritten: 'No written instruction for this situation appears on the discharge paper.',
    addedToAskListNote: 'Added to your persistent "Ask Before You Leave" list.',
    alreadyInAskListNote: 'Saved in your "Ask Before You Leave" list.',
    translationUnavailableFlag:
      'A reliable translation could not be loaded for this line. Showing the original instruction — flag it for clarification if anything feels uncertain.',
    flagForClarificationBtn: 'Flag for doctor clarification',
    flaggedForClarificationDone: 'Flagged in Ask Before You Leave',
    translatingNote: 'Translating discharge instructions...',
    translationErrorNote:
      'Could not translate instructions right now. Showing original text — flag any unclear item for doctor clarification.',
    retryTranslationBtn: 'Retry translation',
    missingDocTitle: 'No confirmed discharge summary for this patient yet',
    missingDocDescription:
      'To protect patient safety, GharCare never uses made-up patient data in a real session. Upload and confirm the discharge summary first to start the 2 AM Drill.',
    emptyItemsTitle: 'No confirmed medicines or warning signs yet',
    emptyItemsDescription:
      'Confirm at least one medicine or warning sign from the discharge summary before starting the 2 AM Drill.',
    goToUploadBtn: 'Upload & confirm summary',
    resumedSessionNote: 'Saved progress restored for this discharge summary.',
    readinessLabel: '2 AM Drill Practice Report',
    readinessTitle: 'Practice & clarification summary',
    readinessSubtitle:
      'This summary shows which written instructions you recalled during practice and which items still need confirmation from the doctor.',
    metricAttempted: 'Questions attempted',
    metricCorrect: 'Correct answers',
    metricIncorrect: 'Incorrect answers',
    metricUnresolved: 'Unresolved instructions',
    metricClarificationTotal: 'Questions requiring doctor clarification',
    statusUnderstood: 'Understood',
    statusNeedsPractice: 'Needs practice',
    statusNeedsClarification: 'Needs doctor clarification',
    understoodMedicinesHeading: 'Medicines whose instructions were correctly understood',
    understoodMedicinesEmpty: 'None answered as understood in this drill.',
    understoodWarningsHeading: 'Warning signs whose written instructions were correctly understood',
    understoodWarningsEmpty: 'None answered as understood in this drill.',
    situationBreakdownHeading: 'Situation-by-situation review',
    unresolvedReminderTitle: 'Clarify unresolved items with the doctor before discharge',
    unresolvedReminderBody: (count) =>
      `${count} ${count === 1 ? 'question still needs' : 'questions still need'} confirmation from the doctor. Review the Ask Before You Leave list together before leaving the hospital.`,
    retakeDrillBtn: 'Practice again',
    backToCarePlanBtn: 'Back to Care Plan',
    askListHeading: 'Ask Before You Leave',
    askListSubtitle:
      'Unresolved questions stay saved here. Mark an item as clarified only after confirming the updated instruction with the doctor.',
    askListUnresolvedHeading: (count) => `Unresolved — ask the doctor (${count})`,
    askListClarifiedHeading: (count) => `Clarified with doctor (${count})`,
    askListEmpty:
      'No unresolved questions yet. Any unclear medicine, missing warning-sign action, or flagged item will appear here automatically.',
    askListAddPlaceholder: 'Add another question to confirm with the doctor...',
    askListAddBtn: 'Add question',
    markClarifiedTrigger: 'Mark as clarified',
    clarifyConfirmPrompt: 'Record the updated instruction confirmed with the doctor:',
    clarifyNotePlaceholder: 'Example: Dr. Rao confirmed to call clinic at 040-5550101...',
    clarifyConfirmCheckbox: 'I confirmed this updated instruction directly with the doctor.',
    clarifySaveBtn: 'Save clarification',
    clarifyCancelBtn: 'Cancel',
    clarifiedByLabel: (name) => `Confirmed by ${name}`,
    clarifiedNoteLabel: 'Doctor-confirmed note',
    categoryLabels: {
      'unanswered-action': 'Unanswered medical action',
      'unclear-medicine': 'Unclear medicine instruction',
      'missing-warning-action': 'Missing warning-sign action',
      'clarification-needed': 'Needs doctor clarification',
    },
    warningScenarioPrompt: (symptom) =>
      `It is 2:00 AM and you notice: "${symptom}". According to the confirmed discharge paper, what should you do?`,
    warningMissingPrompt: (symptom) =>
      `It is 2:00 AM and you notice: "${symptom}". The discharge paper mentions this warning sign, but does not state what action to take. What should you do?`,
    medClearAsNeededPrompt: (medName) =>
      `It is 2:00 AM and symptoms wake the patient. Before giving ${medName}, which instruction matches the confirmed discharge paper?`,
    medClearScheduledPrompt: (medName) =>
      `It is time to check the prescribed medicine ${medName}. Which instruction matches the confirmed discharge paper?`,
    medMissingPrompt: (medName, dose) =>
      `It is 2:00 AM and you are checking ${medName} (${dose}). The discharge paper is missing or unclear on the exact dose or timing. What should you do?`,
    noWarningsGapPrompt:
      'It is 2:00 AM and a new concerning symptom begins. The confirmed discharge paper does not list any warning signs or actions. What should you do?',
    noMedicinesGapPrompt:
      'It is 2:00 AM and discomfort starts. The confirmed discharge paper does not list any home medicines. What should you do?',
    generalNightGapPrompt:
      'It is 2:00 AM and a question comes up that is not written anywhere on the confirmed discharge paper. What should you do?',
    explainWarningClear: (symptom, action) =>
      `The confirmed discharge paper explicitly links "${symptom}" to this action: ${action}. Following the written instruction directly avoids guessing at night.`,
    explainWarningMissing: (symptom) =>
      `The discharge paper mentions "${symptom}" without stating what action to take. GharCare never guesses medical advice, so this must be confirmed with the doctor before leaving.`,
    explainMedicineClear: (medName, dose, timing) =>
      `The confirmed discharge summary specifies ${medName} — ${dose}, ${timing}. Keeping the exact name, dose, and timing prevents accidental double dosing or stopping early.`,
    explainMedicineMissing: (medName) =>
      `One or more details for ${medName} are missing or marked unclear on the discharge paper. Do not guess doses or timings — confirm the exact written instruction with the doctor before leaving.`,
    explainGapMissing:
      'Because this situation is not addressed in the confirmed discharge paper, GharCare will not invent an instruction. Ask the doctor to write down what to do before leaving.',
    wrongWaitMorning: 'Wait until morning and do nothing right now',
    wrongWaitNextVisit: 'Wait until the next routine follow-up visit',
    wrongIgnoreSleep: 'Ignore it and go back to sleep',
    wrongIgnoreWeek: 'Wait a full week before calling anyone',
    wrongDoubleDose: 'Give double the dose right now without checking',
    wrongStopMedicine: (medName) => `Stop ${medName} completely without speaking to the doctor`,
    wrongGuessDose: 'Guess a dose that seems reasonable and give it now',
    wrongGuessAction: 'Guess what to do without checking with the doctor',
    wrongAssumeNoRisk: 'Assume nothing serious can happen overnight',
    askQuestionWarningMissing: (symptom) =>
      `What action should we take at night if "${symptom}" happens? (Action missing on paper)`,
    askQuestionMedMissing: (medName, dose, timing) =>
      `Please clarify exact instructions for ${medName} (paper shows: ${dose}; timing: ${timing})`,
    askQuestionNoWarnings:
      'No warning signs are written on the discharge paper. What symptoms mean we should call the doctor or 108 at night?',
    askQuestionNoMedicines:
      'No home medicines are listed on the discharge paper. What should we do if pain or fever starts at night?',
    askQuestionGeneralNightGap:
      'Who should we contact at night if a symptom appears that is not listed on the discharge paper?',
    askQuestionTranslationUnclear: (label) =>
      `Please confirm the meaning of this discharge instruction in our language: ${label}`,
  },
  te: {
    pageTitle: 'రాత్రి 2 గంటల ప్రాక్టీస్ (2 AM Drill)',
    pageSubtitle: (patientName) =>
      `${patientName} కోసం నిర్ధారించిన డిశ్చార్జ్ సూచనల నుండి మాత్రమే తయారు చేసిన రాత్రి సమయ అభ్యాసం.`,
    practiceBannerExact: PRACTICE_ONLY_EXACT,
    practiceBannerLocalized: 'ఇది ప్రాక్టీస్ మాత్రమే. నిజమైన అత్యవసర పరిస్థితిలో 108 కు కాల్ చేయండి.',
    finalCareDisclaimerExact: FINAL_CARE_DISCLAIMER_EXACT,
    finalCareDisclaimerLocalized:
      'GharCare డాక్టర్ సూచనలను మాత్రమే వివరిస్తుంది. ఇది వ్యాధి నిర్ధారణ చేయదు, మందులు సూచించదు లేదా వైద్య సంరక్షణకు ప్రత్యామ్నాయం కాదు.',
    call108: '108 కు కాల్ చేయండి',
    languageLabel: 'భాష',
    quizSwitchLabel: 'క్విజ్',
    drillSwitchLabel: '2 AM Drill',
    viewDrillTab: 'ప్రాక్టీస్ (3 పరిస్థితులు)',
    viewAskListTab: (count) =>
      count > 0 ? `వెళ్లే ముందు అడగండి (${count})` : 'వెళ్లే ముందు అడగండి',
    clockBadge: 'రాత్రి 2:00',
    situationProgress: (current, total) => `${total} లో పరిస్థితి ${current}`,
    topicWarning: 'రాసిన హెచ్చరిక సంకేతం',
    topicMedicine: 'సూచించిన మందు',
    topicGap: 'కాగితంపై స్పష్టంగా లేదు',
    choicesLabel: 'సమాధానాన్ని ఎంచుకోండి',
    checkAnswerBtn: 'సమాధానం నమోదు చేయండి',
    nextSituationBtn: 'తదుపరి పరిస్థితి',
    seeReadinessBtn: 'సిద్ధత నివేదిక చూడండి',
    understoodHeading: 'అర్థమైంది — డిశ్చార్జ్ కాగితంలోని సూచనతో సరిపోలింది',
    needsPracticeHeading: 'మరింత అభ్యాసం అవసరం — కాగితంపై రాసిన సూచన ఇక్కడ ఉంది',
    needsClarificationHeading: 'డాక్టర్ స్పష్టత అవసరం — కాగితంపై ఏమి చేయాలో రాయలేదు',
    correctActionLabel: 'నిర్ధారించిన సూచన',
    whyAppliesLabel: 'ఇది ఎందుకు వర్తిస్తుంది',
    askBeforeLeavingExact: ASK_BEFORE_LEAVING_EXACT,
    askBeforeLeavingLocalized: 'ఆసుపత్రి నుండి వెళ్లే ముందు మీ డాక్టర్‌ను అడగండి.',
    sourceLineOriginalLabel: 'కాగితంపై ఉన్న అసలు మూల వాక్యం',
    sourceLineTranslatedLabel: 'తెలుగు అర్థం',
    noSourceLineWritten: 'ఈ పరిస్థితికి డిశ్చార్జ్ కాగితంపై ఎలాంటి సూచన రాయబడలేదు.',
    addedToAskListNote: 'మీ "వెళ్లే ముందు అడగండి (Ask Before You Leave)" జాబితాలో సేవ్ చేయబడింది.',
    alreadyInAskListNote: 'ఇప్పటికే "వెళ్లే ముందు అడగండి (Ask Before You Leave)" జాబితాలో సేవ్ అయి ఉంది.',
    translationUnavailableFlag:
      'ఈ వాక్యానికి నమ్మదగిన తెలుగు అనువాదం లోడ్ కాలేదు. అసలు సూచన చూపబడుతోంది — సందేహం ఉంటే డాక్టర్ స్పష్టత కోసం గుర్తించండి.',
    flagForClarificationBtn: 'డాక్టర్ స్పష్టత కోసం గుర్తించండి',
    flaggedForClarificationDone: 'వెళ్లే ముందు అడగండి జాబితాలో చేర్చబడింది',
    translatingNote: 'డిశ్చార్జ్ సూచనలను తెలుగులోకి అనువదిస్తున్నాము...',
    translationErrorNote:
      'ప్రస్తుతం తెలుగు అనువాదం అందుబాటులో లేదు. అసలు ఆంగ్ల పాఠ్యం చూపబడుతోంది — అస్పష్టమైన అంశాలను డాక్టర్ స్పష్టత కోసం గుర్తించండి.',
    retryTranslationBtn: 'మళ్లీ అనువదించండి',
    missingDocTitle: 'ఈ రోగికి నిర్ధారించిన డిశ్చార్జ్ సారాంశం ఇంకా లేదు',
    missingDocDescription:
      'రోగి భద్రత కోసం GharCare అసలు సెషన్‌లో కల్పిత సమాచారాన్ని ఉపయోగించదు. 2 AM Drill ప్రారంభించడానికి ముందుగా డిశ్చార్జ్ సారాంశాన్ని అప్‌లోడ్ చేసి నిర్ధారించండి.',
    emptyItemsTitle: 'నిర్ధారించిన మందులు లేదా హెచ్చరిక సంకేతాలు ఇంకా లేవు',
    emptyItemsDescription:
      '2 AM Drill ప్రారంభించే ముందు కనీసం ఒక మందు లేదా హెచ్చరిక సంకేతాన్ని నిర్ధారించండి.',
    goToUploadBtn: 'సారాంశాన్ని అప్‌లోడ్ చేయండి',
    resumedSessionNote: 'ఈ డిశ్చార్జ్ సారాంశానికి సేవ్ చేసిన ప్రోగ్రెస్ తిరిగి లోడ్ చేయబడింది.',
    readinessLabel: '2 AM Drill ప్రాక్టీస్ నివేదిక',
    readinessTitle: 'అభ్యాసం & స్పష్టత సారాంశం',
    readinessSubtitle:
      'ప్రాక్టీస్ సమయంలో మీరు గుర్తుంచుకున్న రాతపూర్వక సూచనలు మరియు డాక్టర్‌తో నిర్ధారించుకోవాల్సిన అంశాలు ఇక్కడ ఉన్నాయి.',
    metricAttempted: 'ప్రయత్నించిన ప్రశ్నలు',
    metricCorrect: 'సరైన సమాధానాలు',
    metricIncorrect: 'తప్పు సమాధానాలు',
    metricUnresolved: 'పరిష్కారం కాని సూచనలు',
    metricClarificationTotal: 'డాక్టర్ స్పష్టత అవసరమైన ప్రశ్నలు',
    statusUnderstood: 'అర్థమైంది (Understood)',
    statusNeedsPractice: 'అభ్యాసం అవసరం (Needs practice)',
    statusNeedsClarification: 'డాక్టర్ స్పష్టత అవసరం (Needs doctor clarification)',
    understoodMedicinesHeading: 'సరిగ్గా అర్థమైన మందుల సూచనలు',
    understoodMedicinesEmpty: 'ఈ ప్రాక్టీస్‌లో ఇంకా ఏ మందు సరిగ్గా గుర్తించబడలేదు.',
    understoodWarningsHeading: 'సరిగ్గా అర్థమైన హెచ్చరిక సంకేతాల సూచనలు',
    understoodWarningsEmpty: 'ఈ ప్రాక్టీస్‌లో ఇంకా ఏ హెచ్చరిక సంకేతం సరిగ్గా గుర్తించబడలేదు.',
    situationBreakdownHeading: 'ప్రతి పరిస్థితి సమీక్ష',
    unresolvedReminderTitle: 'డిశ్చార్జ్ ముందు డాక్టర్‌తో ఈ ప్రశ్నలను స్పష్టం చేసుకోండి',
    unresolvedReminderBody: (count) =>
      `ఇంకా ${count} ప్రశ్నలకు డాక్టర్ నుండి స్పష్టత అవసరం. ఆసుపత్రి నుండి వెళ్లే ముందు వెళ్లే ముందు అడగండి జాబితాను డాక్టర్‌తో చర్చించండి.`,
    retakeDrillBtn: 'మళ్లీ ప్రాక్టీస్ చేయండి',
    backToCarePlanBtn: 'కేర్ ప్లాన్‌కు తిరిగి వెళ్లండి',
    askListHeading: 'వెళ్లే ముందు అడగండి (Ask Before You Leave)',
    askListSubtitle:
      'పరిష్కారం కాని ప్రశ్నలు ఇక్కడ శాశ్వతంగా ఉంటాయి. డాక్టర్‌తో నిర్ధారించిన తర్వాతే స్పష్టమైందిగా గుర్తించండి.',
    askListUnresolvedHeading: (count) => `డాక్టర్‌ను అడగాల్సినవి (${count})`,
    askListClarifiedHeading: (count) => `డాక్టర్‌తో స్పష్టమైనవి (${count})`,
    askListEmpty:
      'పరిష్కారం కాని ప్రశ్నలు ఇంకా లేవు. అస్పష్టమైన మందులు లేదా హెచ్చరిక చర్యలు ఇక్కడ స్వయంచాలకంగా చేర్చబడతాయి.',
    askListAddPlaceholder: 'డాక్టర్‌ను అడగాల్సిన మరొక ప్రశ్న రాయండి...',
    askListAddBtn: 'ప్రశ్న జోడించు',
    markClarifiedTrigger: 'స్పష్టమైందిగా గుర్తించండి',
    clarifyConfirmPrompt: 'డాక్టర్ నిర్ధారించిన నవీకరించిన సూచనను ఇక్కడ రాయండి:',
    clarifyNotePlaceholder: 'ఉదా: డాక్టర్ రావు క్లినిక్ నంబర్ 040-5550101 కు కాల్ చేయమని చెప్పారు...',
    clarifyConfirmCheckbox: 'ఈ నవీకరించిన సమాచారాన్ని నేను నేరుగా డాక్టర్‌తో నిర్ధారించుకున్నాను.',
    clarifySaveBtn: 'స్పష్టతను సేవ్ చేయండి',
    clarifyCancelBtn: 'రద్దు చేయండి',
    clarifiedByLabel: (name) => `${name} నిర్ధారించారు`,
    clarifiedNoteLabel: 'డాక్టర్ నిర్ధారించిన గమనిక',
    categoryLabels: {
      'unanswered-action': 'సమాధానం లేని వైద్య చర్య',
      'unclear-medicine': 'అస్పష్టమైన మందు సూచన',
      'missing-warning-action': 'హెచ్చరిక చర్య రాయలేదు',
      'clarification-needed': 'డాక్టర్ స్పష్టత అవసరం',
    },
    warningScenarioPrompt: (symptom) =>
      `రాత్రి 2:00 గంటలు అయింది, "${symptom}" కనిపిస్తోంది. నిర్ధారించిన డిశ్చార్జ్ కాగితం ప్రకారం మీరు ఏమి చేయాలి?`,
    warningMissingPrompt: (symptom) =>
      `రాత్రి 2:00 గంటలు అయింది, "${symptom}" కనిపిస్తోంది. కాగితంపై ఈ హెచ్చరిక ఉంది కానీ ఏమి చేయాలో రాయలేదు. మీరు ఏమి చేయాలి?`,
    medClearAsNeededPrompt: (medName) =>
      `రాత్రి 2:00 గంటలకు లక్షణాలతో మెలకువ వచ్చింది. ${medName} ఇచ్చే ముందు, నిర్ధారించిన డిశ్చార్జ్ కాగితంతో సరిపోయే సూచన ఏది?`,
    medClearScheduledPrompt: (medName) =>
      `సూచించిన మందు ${medName} తనిఖీ చేయాల్సిన సమయం అయింది. నిర్ధారించిన డిశ్చార్జ్ కాగితంతో సరిపోయే సూచన ఏది?`,
    medMissingPrompt: (medName, dose) =>
      `రాత్రి 2:00 గంటలకు మీరు ${medName} (${dose}) చూస్తున్నారు. ఖచ్చితమైన మోతాదు లేదా సమయం కాగితంపై స్పష్టంగా లేదు. మీరు ఏమి చేయాలి?`,
    noWarningsGapPrompt:
      'రాత్రి 2:00 గంటలకు కొత్త ఆందోళన కలిగించే లక్షణం మొదలైంది. డిశ్చార్జ్ కాగితంపై ఎలాంటి హెచ్చరిక సంకేతాలు రాయలేదు. మీరు ఏమి చేయాలి?',
    noMedicinesGapPrompt:
      'రాత్రి 2:00 గంటలకు అసౌకర్యం మొదలైంది. డిశ్చార్జ్ కాగితంపై ఇంటి మందులు ఏవీ రాయలేదు. మీరు ఏమి చేయాలి?',
    generalNightGapPrompt:
      'రాత్రి 2:00 గంటలకు డిశ్చార్జ్ కాగితంపై ఎక్కడా రాయని సందేహం వచ్చింది. మీరు ఏమి చేయాలి?',
    explainWarningClear: (symptom, action) =>
      `నిర్ధారించిన డిశ్చార్జ్ కాగితం "${symptom}" కోసం స్పష్టంగా ఈ చర్యను చెబుతోంది: ${action}. రాతపూర్వక సూచనను పాటించడం వల్ల రాత్రిపూట ఊహించాల్సిన అవసరం ఉండదు.`,
    explainWarningMissing: (symptom) =>
      `డిశ్చార్జ్ కాగితంలో "${symptom}" అని ఉంది కానీ ఏమి చేయాలో రాయలేదు. GharCare ఎప్పుడూ వైద్య సలహాను ఊహించదు, కాబట్టి వెళ్లే ముందు డాక్టర్‌ను అడగాలి.`,
    explainMedicineClear: (medName, dose, timing) =>
      `నిర్ధారించిన డిశ్చార్జ్ సారాంశంలో ${medName} — ${dose}, ${timing} అని స్పష్టంగా ఉంది. అసలు పేరు, మోతాదు మరియు సమయాన్ని పాటించడం సురక్షితం.`,
    explainMedicineMissing: (medName) =>
      `${medName} గురించి కొన్ని వివరాలు కాగితంపై లేవు లేదా అస్పష్టంగా ఉన్నాయి. మోతాదు లేదా సమయాన్ని ఊహించకండి — వెళ్లే ముందు డాక్టర్‌తో నిర్ధారించుకోండి.`,
    explainGapMissing:
      'ఈ పరిస్థితి గురించి డిశ్చార్జ్ కాగితంపై రాయబడలేదు కాబట్టి GharCare కొత్త సూచనను సృష్టించదు. వెళ్లే ముందు డాక్టర్‌ను అడిగి రాసుకోండి.',
    wrongWaitMorning: 'ఉదయం వరకు వేచి ఉండి ఇప్పుడు ఏమీ చేయకపోవడం',
    wrongWaitNextVisit: 'తదుపరి డాక్టర్ సందర్శన వరకు వేచి ఉండటం',
    wrongIgnoreSleep: 'దానిని పట్టించుకోకుండా మళ్లీ పడుకోవడం',
    wrongIgnoreWeek: 'ఎవరికీ కాల్ చేయకుండా ఒక వారం వేచి ఉండటం',
    wrongDoubleDose: 'అడగకుండా ఇప్పుడే రెట్టింపు మోతాదు ఇవ్వడం',
    wrongStopMedicine: (medName) => `డాక్టర్‌తో మాట్లాడకుండా ${medName} పూర్తిగా ఆపేయడం`,
    wrongGuessDose: 'అందాజుగా ఒక మోతాదు ఎంచుకుని ఇప్పుడే ఇవ్వడం',
    wrongGuessAction: 'డాక్టర్‌ను అడగకుండా ఊహించుకుని చేయడం',
    wrongAssumeNoRisk: 'రాత్రిపూట ఏమీ ప్రమాదం జరగదని అనుకోవడం',
    askQuestionWarningMissing: (symptom) =>
      `What action should we take at night if "${symptom}" happens? (Action missing on paper)`,
    askQuestionMedMissing: (medName, dose, timing) =>
      `Please clarify exact instructions for ${medName} (paper shows: ${dose}; timing: ${timing})`,
    askQuestionNoWarnings:
      'No warning signs are written on the discharge paper. What symptoms mean we should call the doctor or 108 at night?',
    askQuestionNoMedicines:
      'No home medicines are listed on the discharge paper. What should we do if pain or fever starts at night?',
    askQuestionGeneralNightGap:
      'Who should we contact at night if a symptom appears that is not listed on the discharge paper?',
    askQuestionTranslationUnclear: (label) =>
      `Please confirm the meaning of this discharge instruction in our language: ${label}`,
  },
  hi: {
    pageTitle: 'रात 2 बजे का अभ्यास (2 AM Drill)',
    pageSubtitle: (patientName) =>
      `${patientName} के केवल पक्के किए गए डिस्चार्ज निर्देशों से बना रात की तैयारी का अभ्यास।`,
    practiceBannerExact: PRACTICE_ONLY_EXACT,
    practiceBannerLocalized: 'यह केवल अभ्यास के लिए है। असली आपातकाल में 108 पर कॉल करें।',
    finalCareDisclaimerExact: FINAL_CARE_DISCLAIMER_EXACT,
    finalCareDisclaimerLocalized:
      'GharCare केवल डॉक्टर के निर्देश समझाता है। यह निदान नहीं करता, दवा नहीं लिखता और पेशेवर चिकित्सा देखभाल का विकल्प नहीं है।',
    call108: '108 पर कॉल करें',
    languageLabel: 'भाषा',
    quizSwitchLabel: 'क्विज़',
    drillSwitchLabel: '2 AM Drill',
    viewDrillTab: 'अभ्यास (3 स्थितियाँ)',
    viewAskListTab: (count) =>
      count > 0 ? `जाने से पहले पूछें (${count})` : 'जाने से पहले पूछें',
    clockBadge: 'रात 2:00 बजे',
    situationProgress: (current, total) => `${total} में से स्थिति ${current}`,
    topicWarning: 'लिखा हुआ चेतावनी संकेत',
    topicMedicine: 'लिखी हुई दवा',
    topicGap: 'कागज़ पर स्पष्ट नहीं',
    choicesLabel: 'उत्तर चुनें',
    checkAnswerBtn: 'उत्तर जमा करें',
    nextSituationBtn: 'अगली स्थिति',
    seeReadinessBtn: 'तैयारी रिपोर्ट देखें',
    understoodHeading: 'समझ आ गया — यह लिखे हुए डिस्चार्ज निर्देश से मेल खाता है',
    needsPracticeHeading: 'अभ्यास ज़रूरी है — डिस्चार्ज कागज़ में यह लिखा है',
    needsClarificationHeading: 'डॉक्टर से स्पष्टता ज़रूरी है — कागज़ पर कार्रवाई नहीं लिखी',
    correctActionLabel: 'पक्का निर्देश',
    whyAppliesLabel: 'यह क्यों लागू होता है',
    askBeforeLeavingExact: ASK_BEFORE_LEAVING_EXACT,
    askBeforeLeavingLocalized: 'अस्पताल से जाने से पहले अपने डॉक्टर से पूछें।',
    sourceLineOriginalLabel: 'कागज़ पर लिखी मूल पंक्ति',
    sourceLineTranslatedLabel: 'सरल हिन्दी अर्थ',
    noSourceLineWritten: 'इस स्थिति के लिए डिस्चार्ज कागज़ पर कोई निर्देश नहीं लिखा है।',
    addedToAskListNote: 'आपकी स्थायी "जाने से पहले पूछें (Ask Before You Leave)" सूची में जोड़ा गया।',
    alreadyInAskListNote: 'पहले से "जाने से पहले पूछें (Ask Before You Leave)" सूची में सहेजा गया है।',
    translationUnavailableFlag:
      'इस पंक्ति का भरोसेमंद हिन्दी अनुवाद लोड नहीं हो सका। मूल निर्देश दिखाया जा रहा है — संदेह हो तो डॉक्टर से स्पष्ट करने के लिए चिह्नित करें।',
    flagForClarificationBtn: 'डॉक्टर से स्पष्टता के लिए चिह्नित करें',
    flaggedForClarificationDone: 'जाने से पहले पूछें सूची में जोड़ा गया',
    translatingNote: 'डिस्चार्ज निर्देशों का हिन्दी में अनुवाद हो रहा है...',
    translationErrorNote:
      'अभी हिन्दी अनुवाद नहीं मिल सका। मूल अंग्रेज़ी पाठ दिखाया जा रहा है — अस्पष्ट बात को डॉक्टर से पूछने के लिए चिह्नित करें।',
    retryTranslationBtn: 'फिर से अनुवाद करें',
    missingDocTitle: 'इस मरीज़ का कोई पक्का डिस्चार्ज सारांश अभी नहीं है',
    missingDocDescription:
      'मरीज़ की सुरक्षा के लिए GharCare असली सेशन में काल्पनिक डेटा उपयोग नहीं करता। 2 AM Drill शुरू करने से पहले डिस्चार्ज सारांश अपलोड करके पुष्टि करें।',
    emptyItemsTitle: 'अभी कोई पक्की दवा या चेतावनी संकेत नहीं हैं',
    emptyItemsDescription:
      '2 AM Drill शुरू करने से पहले कम से कम एक दवा या चेतावनी संकेत की पुष्टि करें।',
    goToUploadBtn: 'सारांश अपलोड व पक्का करें',
    resumedSessionNote: 'इस डिस्चार्ज सारांश की सहेजी गई प्रगति वापस लोड हो गई है।',
    readinessLabel: '2 AM Drill अभ्यास रिपोर्ट',
    readinessTitle: 'अभ्यास व स्पष्टता सारांश',
    readinessSubtitle:
      'यह सारांश दिखाता है कि अभ्यास के दौरान कौन-से लिखित निर्देश सही याद आए और किन बातों पर अभी डॉक्टर से पुष्टि ज़रूरी है।',
    metricAttempted: 'प्रयास किए गए प्रश्न',
    metricCorrect: 'सही उत्तर',
    metricIncorrect: 'गलत उत्तर',
    metricUnresolved: 'अनसुलझे निर्देश',
    metricClarificationTotal: 'डॉक्टर से स्पष्ट करने वाले प्रश्न',
    statusUnderstood: 'समझ आ गया (Understood)',
    statusNeedsPractice: 'अभ्यास ज़रूरी (Needs practice)',
    statusNeedsClarification: 'डॉक्टर से स्पष्टता ज़रूरी (Needs doctor clarification)',
    understoodMedicinesHeading: 'वे दवाएं जिनके निर्देश सही समझे गए',
    understoodMedicinesEmpty: 'इस अभ्यास में अभी कोई दवा सही समझी गई श्रेणी में नहीं है।',
    understoodWarningsHeading: 'वे चेतावनी संकेत जिनके लिखित निर्देश सही समझे गए',
    understoodWarningsEmpty: 'इस अभ्यास में अभी कोई चेतावनी संकेत सही समझी गई श्रेणी में नहीं है।',
    situationBreakdownHeading: 'हर स्थिति की समीक्षा',
    unresolvedReminderTitle: 'छुट्टी से पहले इन अनसुलझे सवालों को डॉक्टर से स्पष्ट करें',
    unresolvedReminderBody: (count) =>
      `${count} सवालों पर अभी डॉक्टर की पुष्टि बाकी है। अस्पताल से जाने से पहले जाने से पहले पूछें सूची डॉक्टर के साथ देखें।`,
    retakeDrillBtn: 'फिर से अभ्यास करें',
    backToCarePlanBtn: 'केयर प्लान पर वापस जाएं',
    askListHeading: 'जाने से पहले पूछें (Ask Before You Leave)',
    askListSubtitle:
      'अनसुलझे सवाल यहाँ सहेजे रहते हैं। डॉक्टर से नई जानकारी पक्की करने के बाद ही किसी आइटम को स्पष्ट चिह्नित करें।',
    askListUnresolvedHeading: (count) => `डॉक्टर से पूछना बाकी (${count})`,
    askListClarifiedHeading: (count) => `डॉक्टर से स्पष्ट हो चुका (${count})`,
    askListEmpty:
      'अभी कोई अनसुलझा सवाल नहीं है। कोई भी अस्पष्ट दवा या छूटी हुई चेतावनी कार्रवाई यहाँ अपने आप जुड़ जाएगी।',
    askListAddPlaceholder: 'डॉक्टर से पूछने के लिए एक और सवाल लिखें...',
    askListAddBtn: 'सवाल जोड़ें',
    markClarifiedTrigger: 'स्पष्ट चिह्नित करें',
    clarifyConfirmPrompt: 'डॉक्टर से पक्की की गई अद्यतन जानकारी लिखें:',
    clarifyNotePlaceholder: 'उदाहरण: डॉ. राव ने क्लिनिक 040-5550101 पर कॉल करने की पुष्टि की...',
    clarifyConfirmCheckbox: 'मैंने यह अद्यतन निर्देश सीधे डॉक्टर से पक्का कर लिया है।',
    clarifySaveBtn: 'स्पष्टता सहेजें',
    clarifyCancelBtn: 'रद्द करें',
    clarifiedByLabel: (name) => `${name} ने पुष्टि की`,
    clarifiedNoteLabel: 'डॉक्टर द्वारा पक्का किया नोट',
    categoryLabels: {
      'unanswered-action': 'अनुत्तरित चिकित्सा कार्रवाई',
      'unclear-medicine': 'अस्पष्ट दवा निर्देश',
      'missing-warning-action': 'चेतावनी कार्रवाई नहीं लिखी',
      'clarification-needed': 'डॉक्टर से स्पष्टता ज़रूरी',
    },
    warningScenarioPrompt: (symptom) =>
      `रात के 2:00 बजे हैं और आपको "${symptom}" दिखता है। पक्के डिस्चार्ज कागज़ के अनुसार आपको क्या करना चाहिए?`,
    warningMissingPrompt: (symptom) =>
      `रात के 2:00 बजे हैं और आपको "${symptom}" दिखता है। कागज़ में यह चेतावनी लिखी है, पर क्या करना है यह नहीं लिखा। आपको क्या करना चाहिए?`,
    medClearAsNeededPrompt: (medName) =>
      `रात के 2:00 बजे लक्षणों से मरीज़ की नींद खुलती है। ${medName} देने से पहले, कौन-सा निर्देश पक्के डिस्चार्ज कागज़ से मेल खाता है?`,
    medClearScheduledPrompt: (medName) =>
      `लिखी हुई दवा ${medName} जाँचने का समय है। कौन-सा निर्देश पक्के डिस्चार्ज कागज़ से मेल खाता है?`,
    medMissingPrompt: (medName, dose) =>
      `रात के 2:00 बजे आप ${medName} (${dose}) देख रहे हैं। कागज़ पर सही खुराक या समय स्पष्ट नहीं है। आपको क्या करना चाहिए?`,
    noWarningsGapPrompt:
      'रात के 2:00 बजे कोई नया चिंताजनक लक्षण शुरू होता है। पक्के डिस्चार्ज कागज़ पर कोई चेतावनी संकेत या कार्रवाई नहीं लिखी है। आपको क्या करना चाहिए?',
    noMedicinesGapPrompt:
      'रात के 2:00 बजे तकलीफ़ शुरू होती है। पक्के डिस्चार्ज कागज़ पर घर की कोई दवा नहीं लिखी है। आपको क्या करना चाहिए?',
    generalNightGapPrompt:
      'रात के 2:00 बजे ऐसा सवाल आता है जिसका जवाब पक्के डिस्चार्ज कागज़ में कहीं नहीं लिखा है। आपको क्या करना चाहिए?',
    explainWarningClear: (symptom, action) =>
      `पक्का डिस्चार्ज कागज़ "${symptom}" के लिए साफ तौर पर यह कार्रवाई बताता है: ${action}। लिखे हुए निर्देश का पालन करने से रात में अंदाज़ा नहीं लगाना पड़ता।`,
    explainWarningMissing: (symptom) =>
      `डिस्चार्ज कागज़ में "${symptom}" लिखा है पर क्या कदम उठाना है यह नहीं लिखा। GharCare कभी अंदाज़ा नहीं लगाता, इसलिए जाने से पहले डॉक्टर से पूछना ज़रूरी है।`,
    explainMedicineClear: (medName, dose, timing) =>
      `पक्के डिस्चार्ज सारांश में ${medName} — ${dose}, ${timing} लिखा है। ठीक वही नाम, खुराक और समय मानने से गलती से दोगुनी खुराक या दवा बंद होने से बचाव होता है।`,
    explainMedicineMissing: (medName) =>
      `${medName} की कुछ जानकारी कागज़ पर अधूरी या अस्पष्ट है। खुराक या समय का अंदाज़ा न लगाएं — जाने से पहले डॉक्टर से सही निर्देश पक्का करें।`,
    explainGapMissing:
      'क्योंकि यह स्थिति पक्के डिस्चार्ज कागज़ में नहीं लिखी है, GharCare कोई नया निर्देश नहीं गढ़ेगा। जाने से पहले डॉक्टर से लिखवाकर पूछ लें।',
    wrongWaitMorning: 'सुबह तक इंतज़ार करें और अभी कुछ न करें',
    wrongWaitNextVisit: 'अगली नियमित फॉलो-अप विज़िट तक इंतज़ार करें',
    wrongIgnoreSleep: 'इसे अनदेखा करें और वापस सो जाएं',
    wrongIgnoreWeek: 'किसी को कॉल किए बिना एक हफ़्ते तक इंतज़ार करें',
    wrongDoubleDose: 'पूछे बिना अभी दोगुनी खुराक दे दें',
    wrongStopMedicine: (medName) => `डॉक्टर से बात किए बिना ${medName} पूरी तरह बंद कर दें`,
    wrongGuessDose: 'अंदाज़े से कोई खुराक चुनकर अभी दे दें',
    wrongGuessAction: 'डॉक्टर से पूछे बिना खुद अंदाज़ा लगाकर काम करें',
    wrongAssumeNoRisk: 'मान लें कि रात भर में कुछ गंभीर नहीं हो सकता',
    askQuestionWarningMissing: (symptom) =>
      `What action should we take at night if "${symptom}" happens? (Action missing on paper)`,
    askQuestionMedMissing: (medName, dose, timing) =>
      `Please clarify exact instructions for ${medName} (paper shows: ${dose}; timing: ${timing})`,
    askQuestionNoWarnings:
      'No warning signs are written on the discharge paper. What symptoms mean we should call the doctor or 108 at night?',
    askQuestionNoMedicines:
      'No home medicines are listed on the discharge paper. What should we do if pain or fever starts at night?',
    askQuestionGeneralNightGap:
      'Who should we contact at night if a symptom appears that is not listed on the discharge paper?',
    askQuestionTranslationUnclear: (label) =>
      `Please confirm the meaning of this discharge instruction in our language: ${label}`,
  },
};
