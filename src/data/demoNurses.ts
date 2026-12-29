import type {
  DemoNurseProfile,
  DischargeSummary,
  HomeNurseCareType,
  HomeNurseLanguage,
} from '../types/gharcare';

export const HOME_NURSE_DISCLAIMER = 'Demo only. Not for emergencies. Call 108.';

export const HOME_NURSE_CARE_TYPES: Array<{
  id: HomeNurseCareType;
  label: string;
  description: string;
}> = [
  {
    id: 'wound-dressing',
    label: 'Wound dressing',
    description: 'Sterile dressing changes and post-operative stitch care as directed.',
  },
  {
    id: 'injections',
    label: 'Injections as prescribed',
    description: 'Administering prescribed IM/SC injections strictly per doctor orders.',
  },
  {
    id: 'elderly-care',
    label: 'Elderly care',
    description: 'Mobility support, routine monitoring, and assisted post-discharge recovery.',
  },
  {
    id: 'vital-checks',
    label: 'Vital checks',
    description: 'Blood pressure, pulse, oxygen saturation, temperature, and blood sugar checks.',
  },
];

export const HOME_NURSE_LANGUAGES: HomeNurseLanguage[] = ['English', 'Telugu', 'Hindi'];

export function getCareTypeLabel(careType: HomeNurseCareType): string {
  const found = HOME_NURSE_CARE_TYPES.find((item) => item.id === careType);
  return found ? found.label : 'Vital checks';
}

export const DEMO_NURSE_PROFILES: DemoNurseProfile[] = [
  {
    id: 'demo_nurse_ananya',
    demoLabel: 'Demo profile',
    name: 'Ananya Reddy, RN',
    roleTitle: 'Post-Surgical & Wound Care Nurse',
    careTypes: ['wound-dressing', 'vital-checks', 'injections'],
    skills: [
      'Sterile wound dressing',
      'Prescribed IM/SC injections',
      'Blood pressure & SpO2 checks',
    ],
    languages: ['English', 'Telugu', 'Hindi'],
    availability: 'Mon–Sat · 7:00 AM – 2:00 PM',
    areasServed: 'Banjara Hills, Jubilee Hills, Madhapur',
  },
  {
    id: 'demo_nurse_farhan',
    demoLabel: 'Demo profile',
    name: 'Farhan Siddiqui, GNM',
    roleTitle: 'Medication & Vital Monitoring Nurse',
    careTypes: ['injections', 'vital-checks', 'wound-dressing'],
    skills: [
      'Injections as prescribed',
      'Vital checks & glucose monitoring',
      'Basic dressing changes',
    ],
    languages: ['English', 'Hindi'],
    availability: 'Daily · 8:00 AM – 6:00 PM',
    areasServed: 'Secunderabad, Begumpet, Ameerpet',
  },
  {
    id: 'demo_nurse_lakshmi',
    demoLabel: 'Demo profile',
    name: 'Lakshmi Devi, BSc Nursing',
    roleTitle: 'Senior & Recovery Support Nurse',
    careTypes: ['elderly-care', 'vital-checks', 'wound-dressing'],
    skills: [
      'Elderly care & safe mobility support',
      'Daily vital checks',
      'Surgical dressing care',
    ],
    languages: ['Telugu', 'English'],
    availability: 'Mon–Sun · 9:00 AM – 5:00 PM',
    areasServed: 'Kukatpally, Kondapur, Gachibowli',
  },
  {
    id: 'demo_nurse_meera',
    demoLabel: 'Demo profile',
    name: 'Meera Nair, RN',
    roleTitle: 'Home Recovery & Elderly Care Nurse',
    careTypes: ['elderly-care', 'injections', 'vital-checks'],
    skills: [
      'Elderly care & caregiver coaching',
      'Prescribed insulin & SC injections',
      'Vital signs tracking',
    ],
    languages: ['English', 'Hindi', 'Telugu'],
    availability: 'Tue–Sun · 10:00 AM – 7:00 PM',
    areasServed: 'Hitech City, Miyapur, Manikonda',
  },
];

export function buildSharedCarePlanSnapshot(summary: DischargeSummary): string {
  const lines: string[] = [];
  lines.push(`Patient: ${summary.patientName}${summary.ageOrNote ? ` (${summary.ageOrNote})` : ''}`);
  if (summary.hospitalName || summary.dischargeDate) {
    lines.push(
      `Discharge: ${[summary.dischargeDate, summary.hospitalName].filter(Boolean).join(' · ')}`
    );
  }
  if (summary.reasonForStay) {
    lines.push(`Reason for stay: ${summary.reasonForStay}`);
  }
  if (summary.plainOverview) {
    lines.push(`Overview: ${summary.plainOverview}`);
  }
  if (summary.medications.length > 0) {
    const medLines = summary.medications
      .slice(0, 8)
      .map((m) => `- ${m.name} (${m.dose || 'dose per doctor'}): ${m.timingLabel || m.howToTake}`);
    lines.push('Confirmed medicines:');
    lines.push(...medLines);
  }
  if (summary.warningSigns.length > 0) {
    const warningLines = summary.warningSigns
      .slice(0, 5)
      .map((w) => `- ${w.symptom} -> ${w.action}`);
    lines.push('Warning signs listed in discharge note:');
    lines.push(...warningLines);
  }
  return lines.join('\n').slice(0, 1950);
}
