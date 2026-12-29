import type {
  DailyTask,
  DischargeSummary,
  GlossaryTerm,
  Medication,
  QuizQuestion,
  TimeSlot,
  WarningSign,
} from '../types/gharcare';

const MEDICAL_DICTIONARY: Array<{
  pattern: RegExp;
  term: string;
  plainMeaning: string;
}> = [
  { pattern: /\bPO\b/i, term: 'PO', plainMeaning: 'Take by mouth (swallow with water or food).' },
  { pattern: /\bBID\b/i, term: 'BID', plainMeaning: 'Twice a day (for example, morning and evening).' },
  { pattern: /\bTID\b/i, term: 'TID', plainMeaning: 'Three times a day.' },
  { pattern: /\bQID\b/i, term: 'QID', plainMeaning: 'Four times a day.' },
  { pattern: /\bQD\b|\bOD\b/i, term: 'QD / OD', plainMeaning: 'Once every day.' },
  { pattern: /\bQHS\b|\bHS\b/i, term: 'HS / QHS', plainMeaning: 'At bedtime.' },
  { pattern: /\bPRN\b/i, term: 'PRN', plainMeaning: 'Only as needed when symptoms happen.' },
  { pattern: /\bQ4H\b/i, term: 'Q4H', plainMeaning: 'Every 4 hours (no closer together).' },
  { pattern: /\bQ6H\b/i, term: 'Q6H', plainMeaning: 'Every 6 hours (no closer together).' },
  { pattern: /\bQ8H\b/i, term: 'Q8H', plainMeaning: 'Every 8 hours.' },
  { pattern: /\bQ12H\b/i, term: 'Q12H', plainMeaning: 'Every 12 hours.' },
  { pattern: /\bAC\b/i, term: 'AC', plainMeaning: 'Before meals.' },
  { pattern: /\bPC\b/i, term: 'PC', plainMeaning: 'After meals.' },
  { pattern: /\bdyspnea\b/i, term: 'Dyspnea', plainMeaning: 'Shortness of breath or feeling winded.' },
  { pattern: /\bafebrile\b/i, term: 'Afebrile', plainMeaning: 'No fever (normal temperature).' },
  { pattern: /\bpyrexia\b/i, term: 'Pyrexia', plainMeaning: 'Fever (high body temperature).' },
  { pattern: /\bhypertension\b|\bHTN\b/i, term: 'Hypertension (HTN)', plainMeaning: 'High blood pressure.' },
  {
    pattern: /\borthostatic\s+hypotension\b/i,
    term: 'Orthostatic hypotension',
    plainMeaning: 'A brief drop in blood pressure when standing up, which can cause dizziness.',
  },
  { pattern: /\bedema\b/i, term: 'Edema', plainMeaning: 'Swelling caused by extra fluid (often in legs or ankles).' },
  { pattern: /\bambulate\b/i, term: 'Ambulate', plainMeaning: 'Walk gently on your feet.' },
  { pattern: /\banalgesic\b/i, term: 'Analgesic', plainMeaning: 'Medicine used to ease pain.' },
  { pattern: /\bantipyretic\b/i, term: 'Antipyretic', plainMeaning: 'Medicine used to lower a fever.' },
  { pattern: /\bSpO2\b/i, term: 'SpO2', plainMeaning: 'Blood oxygen level measured by a fingertip sensor.' },
  { pattern: /\bf\/u\b/i, term: 'f/u', plainMeaning: 'Follow-up appointment.' },
  { pattern: /\bPCP\b/i, term: 'PCP', plainMeaning: 'Primary care provider (your regular family doctor).' },
  { pattern: /\bMDI\b/i, term: 'MDI', plainMeaning: 'Handheld inhaler that releases medicine as a fine puff.' },
  { pattern: /\bSOB\b/i, term: 'SOB', plainMeaning: 'Shortness of breath.' },
];

function expandInstructionLine(raw: string): string {
  return raw
    .replace(/\bPO\b/g, 'by mouth')
    .replace(/\bBID\b/g, 'twice a day')
    .replace(/\bTID\b/g, 'three times a day')
    .replace(/\bQID\b/g, 'four times a day')
    .replace(/\bQD\b/g, 'once a day')
    .replace(/\bQHS\b|\bHS\b/g, 'at bedtime')
    .replace(/\bPRN\b/g, 'only as needed')
    .replace(/\bQ6H\b/g, 'every 6 hours')
    .replace(/\bQ8H\b/g, 'every 8 hours')
    .replace(/\bQ12H\b/g, 'every 12 hours')
    .replace(/\bQ4H\b/g, 'every 4 hours')
    .replace(/\bx\s*(\d+)\s*d(?:ays?)?\b/gi, 'for $1 days')
    .replace(/\bf\/u\b/gi, 'follow-up')
    .replace(/\bPCP\b/g, 'regular doctor');
}

function inferSlots(line: string): TimeSlot[] {
  const lower = line.toLowerCase();
  if (/\bprn\b|as needed|only if|when needed/.test(lower)) return ['as-needed'];
  if (/\bbid\b|twice|q12h/.test(lower)) return ['morning', 'evening'];
  if (/\btid\b|three times|q8h/.test(lower)) return ['morning', 'afternoon', 'evening'];
  if (/\bqhs\b|bedtime|night|evening/.test(lower)) return ['evening'];
  if (/\bafternoon|noon|lunch/.test(lower)) return ['afternoon'];
  return ['morning'];
}

function timingLabelFromSlots(slots: TimeSlot[]): string {
  if (slots.includes('as-needed')) return 'As needed';
  if (slots.length === 3) return 'Morning, Afternoon & Evening';
  if (slots.length === 2) return 'Morning & Evening';
  if (slots[0] === 'evening') return 'Every Evening';
  if (slots[0] === 'afternoon') return 'Every Afternoon';
  return 'Every Morning';
}

export function parseDischargeText(rawInput: string): DischargeSummary {
  const cleaned = rawInput.trim();
  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•\s]+/, '').trim())
    .filter((line) => line.length > 0);

  // Try to pull basic metadata lines
  const patientMatch = cleaned.match(/(?:patient(?:\s+name)?\s*[:\-]\s*)([^\n|]+)/i);
  const dateMatch = cleaned.match(/(?:discharge\s+date\s*[:\-]\s*)([^\n|]+)/i);
  const hospitalMatch = cleaned.match(/(?:hospital|facility|clinic)\s*[:\-]\s*([^\n|]+)/i);
  const diagnosisMatch = cleaned.match(/(?:primary\s+diagnosis|diagnosis|reason\s+for\s+stay)\s*[:\-]\s*([^\n]+)/i);

  // Extract glossary matches
  const glossary: GlossaryTerm[] = [];
  for (const entry of MEDICAL_DICTIONARY) {
    const match = lines.find((line) => entry.pattern.test(line));
    if (match) {
      glossary.push({
        term: entry.term,
        plainMeaning: entry.plainMeaning,
        exampleInNote: match.slice(0, 88),
      });
    }
  }

  // Extract medications
  const medRegex =
    /(\d+\s*(?:mg|mcg|g|ml|units?|puffs?|drops?|tablet|tab|cap|sachet|packet)|\bPO\b|\bBID\b|\bTID\b|\bQID\b|\bPRN\b|\binhaler\b|\btablet\b|\bcapsule\b)/i;
  const medications: Medication[] = [];
  const seenMedNames = new Set<string>();

  for (const line of lines) {
    if (
      /^(?:hospital|patient|discharge\s+date|primary\s+diagnosis|diagnosis|follow-up|activity|return|warning)/i.test(
        line
      )
    ) {
      continue;
    }
    if (medRegex.test(line) && !/fever|temp|temperature|bring|call|seek emergency/i.test(line)) {
      const stripped = line.replace(/^\d+[.)]\s*/, '');
      const namePart = stripped.split(/\s*(?:[-–—:]|\bPO\b|\bBID\b|\bTID\b|\bQD\b|\bPRN\b)/i)[0].trim();
      const shortName = namePart.slice(0, 56) || stripped.slice(0, 48);
      if (seenMedNames.has(shortName.toLowerCase())) continue;
      seenMedNames.add(shortName.toLowerCase());

      const slots = inferSlots(stripped);
      const durationMatch = stripped.match(/(?:x\s*\d+\s*d(?:ays?)?|for\s+\d+\s*days?)/i);
      const isPrn = slots.includes('as-needed');

      medications.push({
        id: `med-custom-${medications.length + 1}`,
        name: shortName,
        dose: stripped.match(/\d+\s*(?:tablet|tab|capsule|cap|puff|sachet|packet|drop)s?/i)?.[0] ?? 'Follow label dose',
        plainPurpose: 'Listed in your uploaded discharge instructions. Ask your pharmacist if unsure what it treats.',
        howToTake: expandInstructionLine(stripped),
        timingLabel: timingLabelFromSlots(slots),
        slots,
        duration: durationMatch ? expandInstructionLine(durationMatch[0]) : isPrn ? 'Only when needed' : 'Check prescription bottle',
        status: isPrn ? 'new' : durationMatch ? 'short-course' : 'continued',
        statusLabel: isPrn ? 'As needed' : durationMatch ? 'Short course' : 'Confirm with pharmacist',
      });
    }
  }

  // Extract follow-ups
  const followUpLines = lines.filter((line) =>
    /follow[- ]?up|f\/u|appointment|visit|clinic|see\s+dr|repeat\s+(?:lab|x-ray|test)/i.test(line)
  );

  // Extract warning signs
  const warningSigns: WarningSign[] = [];
  for (const line of lines) {
    if (/emergency|911|108|112|chest pain|bluish|confusion|fainting|trouble breathing|severe dyspnea/i.test(line)) {
      warningSigns.push({
        id: `warn-custom-er-${warningSigns.length + 1}`,
        symptom: expandInstructionLine(line.replace(/^\d+[.)]\s*/, '')),
        action: 'Seek emergency medical care immediately.',
        level: 'emergency',
      });
    } else if (/call\s+(?:the\s+)?(?:clinic|doctor)|fever|worsening|dizziness|rash|diarrhea|unable to keep/i.test(line)) {
      warningSigns.push({
        id: `warn-custom-doc-${warningSigns.length + 1}`,
        symptom: expandInstructionLine(line.replace(/^\d+[.)]\s*/, '')),
        action: 'Call your doctor or clinic the same day.',
        level: 'call-doctor',
      });
    }
  }

  if (warningSigns.length === 0) {
    warningSigns.push(
      {
        id: 'warn-default-doc',
        symptom: 'New fever, worsening pain, rash, or inability to drink fluids',
        action: 'Call your clinic the same day for guidance.',
        level: 'call-doctor',
      },
      {
        id: 'warn-default-er',
        symptom: 'Trouble breathing at rest, chest pain, confusion, or fainting',
        action: 'Seek emergency medical care immediately.',
        level: 'emergency',
      }
    );
  }

  // Extract diet & activity notes
  const dietAndActivity = lines
    .filter((line) => /diet|meal|fluid|water|drink|walk|ambulate|rest|breath|avoid|shower|lift|drive/i.test(line))
    .map((line) => expandInstructionLine(line.replace(/^\d+[.)]\s*/, '')))
    .slice(0, 6);

  if (dietAndActivity.length === 0) {
    dietAndActivity.push(
      'Follow the eating, drinking, and activity notes written on your hospital paper.',
      'Confirm with your doctor when it is safe to resume normal lifting, driving, or work.'
    );
  }

  // Build daily checklist tasks from parsed medications & habits
  const dailyTasks: DailyTask[] = medications.slice(0, 6).map((med) => ({
    id: `task-${med.id}`,
    title: med.name,
    detail: med.howToTake,
    slot: med.slots[0],
    category: 'medicine',
  }));

  dailyTasks.push(
    {
      id: 'task-hydration',
      title: 'Check daily fluids and meals',
      detail: 'Follow the food and drink plan listed in your discharge paper.',
      slot: 'afternoon',
      category: 'hydration',
    },
    {
      id: 'task-monitor',
      title: 'Write down how you feel today',
      detail: 'Note any new symptoms, questions, or temperature readings for your follow-up.',
      slot: 'evening',
      category: 'monitoring',
    }
  );

  // Build dynamic teach-back quiz questions
  const firstMed = medications[0];
  const quizQuestions: QuizQuestion[] = [
    {
      id: 'cq-1',
      topic: 'Medicines',
      question: firstMed
        ? `What is the clearest instruction for taking ${firstMed.name}?`
        : 'If a medicine abbreviation on your discharge paper looks confusing, what should you do?',
      options: firstMed
        ? [
            'Stop it right away without asking',
            firstMed.timingLabel + ' — ' + firstMed.howToTake.slice(0, 60),
            'Take double if a dose is missed',
            'Share it with another family member',
          ]
        : [
            'Guess what it means from memory',
            'Skip the medicine until next month',
            'Ask your doctor, nurse, or pharmacist to confirm before taking it',
            'Take it twice as often to be safe',
          ],
      correctIndex: firstMed ? 1 : 2,
      explanation: firstMed
        ? 'Checking the timing and exact wording helps prevent missed or double doses. Always confirm with your pharmacist if any label differs.'
        : 'When in doubt about any medical shorthand, confirm with your doctor or pharmacist before changing how you take medicine.',
    },
    {
      id: 'cq-2',
      topic: 'Follow-up care',
      question: 'What is the most helpful thing to bring to your follow-up doctor visit?',
      options: [
        'Nothing is needed for a follow-up',
        'Only your old appointment card',
        'Your discharge papers, all medicine bottles, and a list of symptoms/questions',
        'Only the medicines you stopped last year',
      ],
      correctIndex: 2,
      explanation:
        'Bringing every medicine bottle (including over-the-counter items), your discharge sheet, and written questions helps your doctor review your recovery safely.',
    },
    {
      id: 'cq-3',
      topic: 'When to get help',
      question: 'Which symptom should trigger emergency medical care right away?',
      options: [
        'A scheduled appointment next week',
        'Severe trouble breathing at rest, chest pain, fainting, or new confusion',
        'Wanting to ask a question about diet tomorrow',
        'Finishing your morning glass of water',
      ],
      correctIndex: 1,
      explanation:
        'Severe breathing trouble at rest, chest pain, confusion, or fainting require immediate emergency help — never wait for a routine callback.',
    },
    {
      id: 'cq-4',
      topic: 'Safety boundaries',
      question: 'If you feel side effects or want to change a dose written on your summary, who decides?',
      options: [
        'Change it yourself based on how you feel',
        'This app can adjust your dose automatically',
        'Your prescribing doctor or licensed pharmacist',
        'Stop every medicine until next year',
      ],
      correctIndex: 2,
      explanation:
        "This app explains a doctor's instructions. It does not diagnose or change treatment. Always speak with your doctor or pharmacist before changing any dose.",
    },
  ];

  const patientName = patientMatch?.[1]?.trim() || 'Your Uploaded Summary';
  const reasonForStay = diagnosisMatch?.[1]?.trim() || 'Personal discharge instructions';

  return {
    id: `custom-${Date.now()}`,
    isSample: false,
    patientName,
    ageOrNote: 'Uploaded locally — kept private in this browser',
    hospitalName: hospitalMatch?.[1]?.trim() || 'Not listed in text',
    dischargeDate: dateMatch?.[1]?.trim() || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    reasonForStay,
    plainOverview: `This plain-language guide organizes the text you provided into ${medications.length} medicine line${medications.length === 1 ? '' : 's'}, ${followUpLines.length} follow-up note${followUpLines.length === 1 ? '' : 's'}, ${glossary.length} translated medical term${glossary.length === 1 ? '' : 's'}, and clear steps for when to get help. Always double-check doses against your printed pharmacy labels.`,
    rawText: cleaned,
    medications,
    dailyTasks,
    followUps:
      followUpLines.length > 0
        ? followUpLines.slice(0, 3).map((line, i) => ({
            id: `fu-custom-${i + 1}`,
            provider: expandInstructionLine(line.replace(/^\d+[.)]\s*/, '')),
            specialty: 'Follow-up instruction',
            when: 'Confirm exact date & time with the clinic',
            location: 'See your original discharge sheet',
            whatToBring: [
              'Original hospital discharge papers',
              'All current medicine bottles',
              'Your symptom notes and questions',
            ],
            questionsToAsk: [
              'Are my medicines still at the right doses?',
              'Which symptoms should I still watch closely?',
            ],
          }))
        : [
            {
              id: 'fu-custom-default',
              provider: 'Schedule a follow-up with your regular doctor',
              specialty: 'General check-in',
              when: 'No specific date was detected in the pasted text',
              location: 'Call your clinic to confirm timing',
              whatToBring: ['Original discharge summary', 'All current medicines'],
              questionsToAsk: ['When should I return for my next check-up?'],
            },
          ],
    warningSigns,
    glossary,
    quizQuestions,
    dietAndActivity,
    contacts: [
      {
        id: 'c-custom-1',
        name: 'Primary Care Clinic',
        role: 'Add your doctor’s phone number',
        phone: 'Not added yet',
      },
      {
        id: 'c-custom-2',
        name: 'Family Caregiver',
        role: 'Add a trusted helper',
        phone: 'Not added yet',
      },
    ],
    shiftChecklist: [
      {
        id: 'shift-c-1',
        label: 'Match every pharmacy label to the discharge sheet',
        detail: 'Check medicine name, strength, and how many times a day.',
      },
      {
        id: 'shift-c-2',
        label: 'Call to confirm the follow-up appointment date',
        detail: 'Write the date and ride plan on the family calendar.',
      },
      {
        id: 'shift-c-3',
        label: 'Save doctor and pharmacy phone numbers below',
        detail: 'Keep numbers easy for everyone at home to find.',
      },
    ],
  };
}
