import type { DischargeSummary } from '../types/gharcare';

export const SAMPLE_DISCHARGE_SUMMARY: DischargeSummary = {
  id: 'sample-ramesh-patel-2026',
  isSample: true,
  sampleNotice:
    'Made-up sample discharge summary for demonstration only. All patient details, hospital names, medicines, dates, and phone numbers below are completely fictional.',
  patientName: 'Mr. Ramesh Patel',
  ageOrNote: 'Age 68 (Fictional Example Patient)',
  hospitalName: 'Riverview General Hospital (Example Only)',
  dischargeDate: '24 Dec 2026',
  reasonForStay: 'Mild Lung Infection (Community-Acquired Pneumonia) & Dehydration',
  plainOverview:
    'Mr. Patel stayed in the hospital for 3 days for a lung infection (pneumonia) and low fluids. His fever and oxygen levels improved, and he is ready to finish healing safely at home. The main goals this week are finishing his 5 remaining days of antibiotic tablets, drinking steady fluids, resting between short gentle walks, checking his temperature twice a day, and visiting his regular doctor next week.',
  rawText: `FICTIONAL SAMPLE DISCHARGE SUMMARY — FOR DEMONSTRATION ONLY
Hospital: Riverview General Hospital (Made-up Example)
Patient: Ramesh Patel (68M) | Discharge Date: 24 Dec 2026
Primary Diagnosis: Uncomplicated community-acquired pneumonia (CAP), mild dehydration.
Hospital Course: Treated with IV ceftriaxone/azithromycin, oral hydration, and antipyretics. Afebrile x 36 hrs. SpO2 96% on room air. Mild residual cough expected for 2-3 weeks.

DISCHARGE MEDICATIONS:
1. Amoxicillin-Clavulanate 875/125 mg PO BID x 5 days (with meals). Complete full course.
2. Paracetamol (Acetaminophen) 500 mg PO TID PRN fever or discomfort. Max 3,000 mg in 24 hrs.
3. Oral Rehydration Salts (ORS) — 1 sachet in 1 L clean water PO daily x 3 days; sip throughout the day.
4. Amlodipine 5 mg PO QD in the morning (continue usual home antihypertensive; unchanged).
5. Salbutamol MDI inhaler — 2 puffs INH Q6H PRN mild wheezing or dyspnea.

ACTIVITY & DIET:
- Rest as needed; ambulate gently indoors 5-10 min, 2-3 times/day as tolerated.
- Deep breathing exercises: 5 slow breaths every 2 hours while awake.
- Soft, nourishing meals; aim for 6-8 cups total fluids daily unless otherwise instructed.
- Avoid smoking, incense smoke, dust, and very cold drafts.
- Monitor temperature BID (morning & evening) and watch for orthostatic hypotension when standing up.

FOLLOW-UP:
- f/u PCP (Dr. Kavita Rao) in 7-10 days (Target: 2 Jan 2027) for repeat chest exam.
- Bring discharge summary, complete medication list, and home temperature log.
- Consider repeat chest X-ray in 6 weeks only if cough persists per PCP review.

RETURN PRECAUTIONS:
- Call clinic same day for fever >= 100.4°F (38°C) returning, worsening cough/phlegm, dizziness on standing, or trouble finishing fluids.
- Seek EMERGENCY CARE (call local emergency services) for severe dyspnea at rest, bluish lips/fingertips, chest pain, new confusion, fainting, or inability to keep water down.`,
  medications: [
    {
      id: 'med-amox',
      name: 'Amoxicillin-Clavulanate 875/125 mg',
      dose: '1 tablet',
      plainPurpose: 'Antibiotic to finish clearing the lung infection.',
      howToTake: 'Swallow whole with a meal and a full glass of water.',
      timingLabel: 'Morning & Evening',
      slots: ['morning', 'evening'],
      duration: '5 more days — finish all tablets even if feeling better.',
      status: 'short-course',
      statusLabel: 'Short course (5 days)',
      caution: 'Taking with food helps protect the stomach. Call the clinic if a rash or severe diarrhea appears.',
      sourceLine: '1. Amoxicillin-Clavulanate 875/125 mg PO BID x 5 days (with meals). Complete full course.',
      supplyRemaining: 8,
      lowSupplyThreshold: 4,
      supplyUnit: 'tablets',
    },
    {
      id: 'med-para',
      name: 'Paracetamol (Acetaminophen) 500 mg',
      dose: '1 tablet',
      plainPurpose: 'Helps lower fever and ease chest or body aches.',
      howToTake: 'Take only when needed, leaving at least 6 hours between doses.',
      timingLabel: 'As needed (up to 3 times a day)',
      slots: ['as-needed'],
      duration: 'Only while having fever or discomfort.',
      status: 'new',
      statusLabel: 'As needed',
      caution: 'Do not take more than 3,000 mg (6 tablets) in 24 hours. Check other cold medicines so you do not double up.',
      sourceLine: '2. Paracetamol (Acetaminophen) 500 mg PO TID PRN fever or discomfort. Max 3,000 mg in 24 hrs.',
      supplyRemaining: 10,
      lowSupplyThreshold: 4,
      supplyUnit: 'tablets',
    },
    {
      id: 'med-ors',
      name: 'Oral Rehydration Salts (ORS)',
      dose: '1 packet mixed in 1 liter of clean water',
      plainPurpose: 'Replaces water and salts lost during the fever.',
      howToTake: 'Stir completely. Take small sips steadily across the morning and afternoon.',
      timingLabel: 'Sip through the day',
      slots: ['morning', 'afternoon'],
      duration: 'Next 3 days.',
      status: 'short-course',
      statusLabel: 'Short course (3 days)',
      caution: 'Throw away any leftover mixed drink after 24 hours and make a fresh batch.',
      sourceLine: '3. Oral Rehydration Salts (ORS) — 1 sachet in 1 L clean water PO daily x 3 days; sip throughout the day.',
      supplyRemaining: 2,
      lowSupplyThreshold: 3,
      supplyUnit: 'packets',
    },
    {
      id: 'med-amlo',
      name: 'Amlodipine 5 mg',
      dose: '1 tablet',
      plainPurpose: 'Usual blood pressure medicine (unchanged from before hospital).',
      howToTake: 'Take at the same time every morning with water.',
      timingLabel: 'Every Morning',
      slots: ['morning'],
      duration: 'Ongoing home medicine.',
      status: 'continued',
      statusLabel: 'Same as before',
      sourceLine: '4. Amlodipine 5 mg PO QD in the morning (continue usual home antihypertensive; unchanged).',
      supplyRemaining: 3,
      lowSupplyThreshold: 5,
      supplyUnit: 'tablets',
    },
    {
      id: 'med-salb',
      name: 'Salbutamol Reliever Inhaler',
      dose: '2 puffs',
      plainPurpose: 'Opens the airways if the chest feels tight or wheezy.',
      howToTake: 'Shake well, breathe out gently, inhale slowly while pressing, hold for 5–10 seconds.',
      timingLabel: 'As needed (at least 6 hours apart)',
      slots: ['as-needed'],
      duration: 'Keep nearby during recovery.',
      status: 'new',
      statusLabel: 'As needed',
      caution: 'If you need this inhaler more often than every 6 hours, or breathing gets harder while resting, seek urgent medical care.',
      sourceLine: '5. Salbutamol MDI inhaler — 2 puffs INH Q6H PRN mild wheezing or dyspnea.',
      supplyRemaining: 1,
      lowSupplyThreshold: 1,
      supplyUnit: 'inhaler',
    },
  ],
  dailyTasks: [
    {
      id: 'task-m-bp',
      title: 'Take morning blood pressure tablet',
      detail: 'Amlodipine 5 mg — 1 tablet with water.',
      slot: 'morning',
      category: 'medicine',
    },
    {
      id: 'task-m-abx',
      title: 'Take morning antibiotic with breakfast',
      detail: 'Amoxicillin-Clavulanate 875/125 mg — 1 tablet with food.',
      slot: 'morning',
      category: 'medicine',
    },
    {
      id: 'task-m-temp',
      title: 'Check and write down morning temperature',
      detail: 'Call the clinic if fever returns to 100.4°F (38°C) or higher.',
      slot: 'morning',
      category: 'monitoring',
    },
    {
      id: 'task-m-ors',
      title: 'Mix 1 liter fresh ORS drink',
      detail: 'Sip small amounts through the morning and afternoon.',
      slot: 'morning',
      category: 'hydration',
    },
    {
      id: 'task-a-walk',
      title: 'Take a slow 5–10 minute walk indoors',
      detail: 'Stand up slowly first to avoid dizziness. Rest right after.',
      slot: 'afternoon',
      category: 'activity',
    },
    {
      id: 'task-a-breath',
      title: 'Do 5 slow deep breaths',
      detail: 'Repeat gently every 2 hours while awake to keep lungs clear.',
      slot: 'afternoon',
      category: 'breathing',
    },
    {
      id: 'task-a-fluid',
      title: 'Finish afternoon water, soup, or ORS cup',
      detail: 'Goal: 6 to 8 cups of total fluids across the whole day.',
      slot: 'afternoon',
      category: 'hydration',
    },
    {
      id: 'task-e-abx',
      title: 'Take evening antibiotic with dinner',
      detail: 'Amoxicillin-Clavulanate 875/125 mg — 1 tablet with food.',
      slot: 'evening',
      category: 'medicine',
    },
    {
      id: 'task-e-temp',
      title: 'Check evening temperature and log how he feels',
      detail: 'Note cough, energy level, and how well he drank fluids today.',
      slot: 'evening',
      category: 'monitoring',
    },
    {
      id: 'task-prn-para',
      title: 'Paracetamol 500 mg only if fever or aches return',
      detail: '1 tablet, wait at least 6 hours between doses (max 6 per day).',
      slot: 'as-needed',
      category: 'medicine',
    },
  ],
  followUps: [
    {
      id: 'fu-pcp',
      provider: 'Dr. Kavita Rao (Primary Care Clinic)',
      specialty: 'Family Doctor Follow-Up',
      when: 'Within 7–10 days (Target: 2 Jan 2027)',
      location: 'Riverview Neighborhood Clinic, 2nd Floor (Example Address)',
      whatToBring: [
        'This Care Plan or original hospital discharge papers',
        'All medicine bottles and inhaler in a bag',
        'Your morning & evening temperature notes',
        'Any questions written down from the week',
      ],
      questionsToAsk: [
        'Is the mild cough healing at the expected pace?',
        'Do I need a repeat chest X-ray in 6 weeks?',
        'Should I continue checking blood pressure at home as usual?',
      ],
      sourceLine: '- f/u PCP (Dr. Kavita Rao) in 7-10 days (Target: 2 Jan 2027) for repeat chest exam.',
    },
  ],
  warningSigns: [
    {
      id: 'warn-call-1',
      symptom: 'Fever of 100.4°F (38°C) or higher comes back',
      action: 'Call your primary care clinic the same day for advice.',
      level: 'call-doctor',
      sourceLine: '- Call clinic same day for fever >= 100.4°F (38°C) returning, worsening cough/phlegm, dizziness on standing, or trouble finishing fluids.',
    },
    {
      id: 'warn-call-2',
      symptom: 'Cough gets worse or brings up darker, thicker mucus',
      action: 'Call your clinic the same day and note when it changed.',
      level: 'call-doctor',
      sourceLine: '- Call clinic same day for fever >= 100.4°F (38°C) returning, worsening cough/phlegm, dizziness on standing, or trouble finishing fluids.',
    },
    {
      id: 'warn-call-3',
      symptom: 'Feeling lightheaded when standing up, or unable to finish fluids',
      action: 'Sit down safely, sip water, and call the clinic the same day.',
      level: 'call-doctor',
      sourceLine: '- Call clinic same day for fever >= 100.4°F (38°C) returning, worsening cough/phlegm, dizziness on standing, or trouble finishing fluids.',
    },
    {
      id: 'warn-call-4',
      symptom: 'Skin rash, itching, or severe loose stools after starting antibiotics',
      action: 'Call the clinic or pharmacist before the next dose.',
      level: 'call-doctor',
      sourceLine: '- Call clinic same day for fever >= 100.4°F (38°C) returning, worsening cough/phlegm, dizziness on standing, or trouble finishing fluids.',
    },
    {
      id: 'warn-er-1',
      symptom: 'Hard to breathe even while sitting quietly or resting',
      action: 'Seek emergency medical care immediately.',
      level: 'emergency',
      sourceLine: '- Seek EMERGENCY CARE (call local emergency services) for severe dyspnea at rest, bluish lips/fingertips, chest pain, new confusion, fainting, or inability to keep water down.',
    },
    {
      id: 'warn-er-2',
      symptom: 'Chest pain, tight pressure, or pain spreading to arm/jaw',
      action: 'Seek emergency medical care immediately.',
      level: 'emergency',
      sourceLine: '- Seek EMERGENCY CARE (call local emergency services) for severe dyspnea at rest, bluish lips/fingertips, chest pain, new confusion, fainting, or inability to keep water down.',
    },
    {
      id: 'warn-er-3',
      symptom: 'Lips, tongue, or fingertips look bluish or gray',
      action: 'Seek emergency medical care immediately.',
      level: 'emergency',
      sourceLine: '- Seek EMERGENCY CARE (call local emergency services) for severe dyspnea at rest, bluish lips/fingertips, chest pain, new confusion, fainting, or inability to keep water down.',
    },
    {
      id: 'warn-er-4',
      symptom: 'New confusion, sudden severe drowsiness, or fainting',
      action: 'Seek emergency medical care immediately.',
      level: 'emergency',
      sourceLine: '- Seek EMERGENCY CARE (call local emergency services) for severe dyspnea at rest, bluish lips/fingertips, chest pain, new confusion, fainting, or inability to keep water down.',
    },
  ],
  glossary: [
    {
      term: 'PO',
      plainMeaning: 'Take by mouth (swallow with water or food).',
      exampleInNote: 'Amoxicillin-Clavulanate 875/125 mg PO BID',
    },
    {
      term: 'BID',
      plainMeaning: 'Twice a day (for example, morning and evening).',
      exampleInNote: 'Monitor temperature BID',
    },
    {
      term: 'TID',
      plainMeaning: 'Three times a day.',
      exampleInNote: 'Paracetamol 500 mg PO TID PRN',
    },
    {
      term: 'QD',
      plainMeaning: 'Once every day.',
      exampleInNote: 'Amlodipine 5 mg PO QD in the morning',
    },
    {
      term: 'PRN',
      plainMeaning: 'Only as needed when a symptom occurs (not on a fixed clock).',
      exampleInNote: 'Salbutamol MDI inhaler PRN mild wheezing',
    },
    {
      term: 'Q6H',
      plainMeaning: 'No more often than once every 6 hours.',
      exampleInNote: '2 puffs INH Q6H PRN',
    },
    {
      term: 'Afebrile',
      plainMeaning: 'No fever (normal body temperature).',
      exampleInNote: 'Afebrile x 36 hrs',
    },
    {
      term: 'SpO2 96% on room air',
      plainMeaning: 'Healthy blood oxygen level (96%) while breathing normal room air without extra oxygen.',
      exampleInNote: 'SpO2 96% on room air',
    },
    {
      term: 'Dyspnea',
      plainMeaning: 'Shortness of breath or feeling winded.',
      exampleInNote: 'Severe dyspnea at rest',
    },
    {
      term: 'Orthostatic hypotension',
      plainMeaning: 'A brief drop in blood pressure when standing up quickly, which can cause dizziness.',
      exampleInNote: 'Watch for orthostatic hypotension when standing up',
    },
    {
      term: 'Ambulate',
      plainMeaning: 'Walk gently on your feet.',
      exampleInNote: 'Ambulate gently indoors 5-10 min',
    },
    {
      term: 'f/u PCP',
      plainMeaning: 'Follow-up visit with your regular primary care doctor.',
      exampleInNote: 'f/u PCP in 7-10 days',
    },
  ],
  dietAndActivity: [
    'Eat soft, warm, easy-to-digest home meals (such as soups, dal, khichdi, yogurt, or toast with eggs).',
    'Aim for 6 to 8 cups of total fluids each day unless a doctor has given a different fluid limit.',
    'Rise slowly from bed: sit at the edge for 30 seconds before standing to prevent dizziness.',
    'Take 2 or 3 short indoor walks (5 to 10 minutes each) and rest whenever tired.',
    'Keep the room airy and free from tobacco smoke, heavy incense smoke, and dust.',
    'A mild leftover cough is common for 2 to 3 weeks after a lung infection.',
  ],
  restrictions: [
    {
      id: 'res-sample-1',
      instruction: 'Avoid smoking, incense smoke, dust, and very cold drafts.',
      sourceLine: '- Avoid smoking, incense smoke, dust, and very cold drafts.',
    },
    {
      id: 'res-sample-2',
      instruction: 'Soft, nourishing meals; aim for 6-8 cups total fluids daily unless otherwise instructed.',
      sourceLine: '- Soft, nourishing meals; aim for 6-8 cups total fluids daily unless otherwise instructed.',
    },
  ],
  quizQuestions: [
    {
      id: 'q1',
      topic: 'Antibiotic course',
      question:
        'Mr. Patel feels completely fine on Day 3 of his antibiotic (Amoxicillin-Clavulanate). What should he do?',
      options: [
        'Stop taking it early since he feels better',
        'Finish all 5 days of tablets with meals',
        'Take double the dose to finish faster',
        'Switch it to paracetamol instead',
      ],
      correctIndex: 1,
      explanation:
        'Doctors instruct patients to finish the full 5-day antibiotic course even after feeling better, so the infection fully clears and does not come back.',
    },
    {
      id: 'q2',
      topic: 'Blood pressure pill',
      question: 'Which medicine is Mr. Patel’s usual home pill that stays unchanged?',
      options: [
        'Amoxicillin-Clavulanate 875/125 mg',
        'Oral Rehydration Salts (ORS)',
        'Amlodipine 5 mg every morning',
        'Salbutamol reliever inhaler',
      ],
      correctIndex: 2,
      explanation:
        'Amlodipine 5 mg once every morning is his usual blood pressure tablet and was not changed during the hospital stay.',
    },
    {
      id: 'q3',
      topic: 'Paracetamol safety',
      question:
        'What does “Paracetamol 500 mg PO TID PRN” mean in everyday language?',
      options: [
        'Take 3 tablets every morning whether needed or not',
        'Take 1 tablet by mouth up to 3 times a day, only when needed for fever or aches',
        'Dissolve 3 tablets in 1 liter of water',
        'Take 1 tablet only at bedtime for 30 days',
      ],
      correctIndex: 1,
      explanation:
        'PO means by mouth, TID means up to three times daily, and PRN means only as needed — never exceeding 3,000 mg (6 tablets) in 24 hours.',
    },
    {
      id: 'q4',
      topic: 'Emergency warning signs',
      question:
        'Which sign means Mr. Patel should get emergency medical care RIGHT AWAY rather than waiting for a clinic call?',
      options: [
        'A mild cough that has stayed the same for 2 days',
        'Feeling slightly tired after a 10-minute walk',
        'Severe trouble breathing while sitting still, or bluish lips',
        'Having a mild appetite at lunch',
      ],
      correctIndex: 2,
      explanation:
        'Trouble breathing at rest, chest pain, bluish lips/fingertips, new confusion, or fainting are emergency signs that need immediate medical help.',
    },
    {
      id: 'q5',
      topic: 'Preventing dizziness',
      question: 'Why should Mr. Patel sit at the edge of the bed for 30 seconds before standing up?',
      options: [
        'To prevent a sudden dizzy spell when blood pressure adjusts',
        'To wait for his antibiotic to work',
        'To measure his oxygen level automatically',
        'Because he is not allowed to walk indoors',
      ],
      correctIndex: 0,
      explanation:
        'After a fever and mild dehydration, blood pressure can dip briefly when standing quickly (orthostatic hypotension). Pausing while seated helps prevent falls.',
    },
    {
      id: 'q6',
      topic: 'Follow-up preparation',
      question: 'When should Mr. Patel see Dr. Kavita Rao for his follow-up visit, and what should he bring?',
      options: [
        'In 6 months, with nothing needed',
        'Within 7–10 days, bringing his discharge summary, all medicines, and temperature log',
        'Only if he runs out of water',
        'Tomorrow morning without calling the clinic',
      ],
      correctIndex: 1,
      explanation:
        'His follow-up is planned within 7–10 days (around 2 Jan 2027). Bringing his medicines, discharge sheet, and temperature notes helps the doctor review recovery safely.',
    },
  ],
  contacts: [
    {
      id: 'c-pcp',
      name: 'Dr. Kavita Rao — Primary Care Clinic',
      role: 'Family Doctor (Example Only)',
      phone: '(555) 014-2890',
      notes: 'Mon–Fri, 8:30 AM – 5:00 PM',
    },
    {
      id: 'c-daughter',
      name: 'Priya Patel',
      role: 'Primary Family Caregiver (Example)',
      phone: '(555) 019-7741',
      notes: 'Morning check-in & clinic rides',
    },
    {
      id: 'c-son',
      name: 'Arjun Patel',
      role: 'Backup Caregiver (Example)',
      phone: '(555) 018-3320',
      notes: 'Evening shift & pharmacy pickup',
    },
    {
      id: 'c-pharm',
      name: 'Oakwood Corner Pharmacy',
      role: 'Local Pharmacy (Example Only)',
      phone: '(555) 012-4410',
      notes: 'Ask pharmacist about food or medicine questions',
    },
  ],
  shiftChecklist: [
    {
      id: 'shift-1',
      label: 'Check pillbox compartments for today',
      detail: 'Verify morning and evening slots match the discharge sheet.',
    },
    {
      id: 'shift-2',
      label: 'Refill clean water pitcher and ORS bottle',
      detail: 'Discard mixed ORS older than 24 hours.',
    },
    {
      id: 'shift-3',
      label: 'Review morning and evening temperature log',
      detail: 'Flag anything 100.4°F (38°C) or higher.',
    },
    {
      id: 'shift-4',
      label: 'Confirm follow-up appointment date and ride',
      detail: 'Target: 2 Jan 2027 with Dr. Kavita Rao.',
    },
    {
      id: 'shift-5',
      label: 'Keep hallway clear and well-lit at night',
      detail: 'Reduces fall risk when getting up to use the bathroom.',
    },
  ],
};
