import { ASK_DOCTOR_LABEL, type Medication, type TimeSlot } from '../types/gharcare';

export type FrequencyPattern =
  | 'once-daily'
  | 'twice-daily'
  | 'three-daily'
  | 'four-daily'
  | 'every-n-hours'
  | 'continuous'
  | 'as-needed'
  | 'unclear';

export interface TimelineDosePoint {
  id: string;
  hour: number; // 0..23.99 in 24h clock
  slot: TimeSlot;
  checklistKey: string;
  isExplicitWrittenTime: boolean;
}

export interface TimelineMedicationRow {
  medication: Medication;
  pattern: FrequencyPattern;
  isPrn: boolean;
  isContinuous: boolean;
  isUnclear: boolean;
  isActiveOnDay: boolean;
  explicitDays: number | null;
  intervalHours: number | null; // e.g., 24, 12, 8, 6, 4
  dosesPerDay: number | null;
  maxDailyNote: string | null;
  doses: TimelineDosePoint[];
  continuousRange: { startHour: number; endHour: number } | null;
  usesCalculatedTimes: boolean;
}

export function extractExplicitDayCount(text: string): number | null {
  const match = text.match(
    /(?:\bx\s*|\bfor\s+|\bnext\s+|\bremaining\s+)?(\d{1,2})\s*(?:more\s+)?d(?:ays?)?\b/i
  );
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num < 1 || num > 90) return null;
  return num;
}

function parseExplicitClockHours(text: string): number[] {
  const found: number[] = [];
  // Match 12h times like "8 AM", "8:30 pm", "10:00AM"
  const twelveHourRegex = /\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/gi;
  let m: RegExpExecArray | null = twelveHourRegex.exec(text);
  while (m !== null) {
    let h = Number(m[1]) % 12;
    const mins = m[2] ? Number(m[2]) : 0;
    if (m[3].toLowerCase() === 'pm') h += 12;
    found.push(h + mins / 60);
    m = twelveHourRegex.exec(text);
  }

  // Match 24h times like "08:00", "20:30" (only if not already captured)
  if (found.length === 0) {
    const twentyFourRegex = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
    let m24: RegExpExecArray | null = twentyFourRegex.exec(text);
    while (m24 !== null) {
      const h = Number(m24[1]);
      const mins = Number(m24[2]);
      found.push(h + mins / 60);
      m24 = twentyFourRegex.exec(text);
    }
  }

  // Deduplicate and sort chronologically
  const unique = Array.from(new Set(found.map((val) => Math.round(val * 100) / 100)));
  unique.sort((a, b) => a - b);
  return unique;
}

function slotForHour(hour: number): TimeSlot {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}

function extractIntervalHours(text: string): number | null {
  const qMatch = text.match(/\bQ(\d{1,2})H\b/i);
  if (qMatch) {
    const n = Number(qMatch[1]);
    if (n >= 1 && n <= 24) return n;
  }
  const everyMatch = text.match(
    /(?:every|at\s+least)\s+(\d{1,2})\s*(?:hours?|hrs?|h)\b/i
  );
  if (everyMatch) {
    const n = Number(everyMatch[1]);
    if (n >= 1 && n <= 24) return n;
  }
  return null;
}

function extractMaxDailyNote(text: string): string | null {
  const match = text.match(
    /(?:max(?:imum)?|do\s+not\s+(?:exceed|take\s+more\s+than))\s+[^.;\n]{3,60}/i
  );
  return match ? match[0].trim() : null;
}

export function formatHourLabel(hour: number, use24Hour: boolean): string {
  const normalized = ((hour % 24) + 24) % 24;
  const wholeHours = Math.floor(normalized);
  const mins = Math.round((normalized - wholeHours) * 60);
  const adjustedHour = mins === 60 ? (wholeHours + 1) % 24 : wholeHours;
  const adjustedMins = mins === 60 ? 0 : mins;
  const mm = String(adjustedMins).padStart(2, '0');

  if (use24Hour) {
    return `${String(adjustedHour).padStart(2, '0')}:${mm}`;
  }

  const suffix = adjustedHour >= 12 ? 'PM' : 'AM';
  const h12 = adjustedHour % 12 === 0 ? 12 : adjustedHour % 12;
  return adjustedMins === 0 ? `${h12} ${suffix}` : `${h12}:${mm} ${suffix}`;
}

export function buildMedicationTimeline(
  medications: Medication[],
  dayNumber: number,
  morningStartHour = 8
): TimelineMedicationRow[] {
  const anchor = Math.max(5, Math.min(11, Math.round(morningStartHour)));

  return medications.map((med) => {
    const combined = `${med.sourceLine || ''} ${med.timingLabel || ''} ${med.howToTake || ''}`;
    const lower = combined.toLowerCase();

    const explicitDays =
      extractExplicitDayCount(med.duration) ||
      extractExplicitDayCount(med.timingLabel) ||
      extractExplicitDayCount(med.sourceLine || '');
    const isActiveOnDay = explicitDays === null || dayNumber <= explicitDays;

    const timingIsAskDoctor =
      med.timingLabel.trim().toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase() ||
      med.dose.trim().toLowerCase() === ASK_DOCTOR_LABEL.toLowerCase();

    const explicitPrnText =
      /\bprn\b|as needed|only\s+(?:when|if)\s+needed|only\s+while/i.test(lower);
    const isPrn = timingIsAskDoctor
      ? explicitPrnText
      : med.slots.includes('as-needed') || explicitPrnText;

    const isContinuous =
      !isPrn &&
      /sip\s+through(?:out)?\s+the\s+day|across\s+the\s+morning\s+and\s+afternoon|throughout\s+the\s+day/i.test(
        lower
      );

    const explicitInterval = extractIntervalHours(combined);
    const maxDailyNote = extractMaxDailyNote(`${med.caution || ''} ${med.sourceLine || ''}`);
    const writtenClockHours = parseExplicitClockHours(`${med.sourceLine || ''} ${med.timingLabel || ''}`);

    // Case 1: Unclear timing ("Ask your doctor") — never invent hours
    if (timingIsAskDoctor && !isPrn) {
      return {
        medication: med,
        pattern: 'unclear',
        isPrn: false,
        isContinuous: false,
        isUnclear: true,
        isActiveOnDay,
        explicitDays,
        intervalHours: null,
        dosesPerDay: null,
        maxDailyNote,
        doses: [],
        continuousRange: null,
        usesCalculatedTimes: false,
      };
    }

    // Case 2: As-Needed (PRN) — show minimum safe interval, never pretend fixed schedule
    if (isPrn) {
      let prnDosesPerDay: number | null = null;
      if (/\btid\b|up\s+to\s+3\s+times|3\s+times/i.test(lower)) prnDosesPerDay = 3;
      else if (/\bqid\b|up\s+to\s+4\s+times|4\s+times/i.test(lower)) prnDosesPerDay = 4;
      else if (/\bbid\b|up\s+to\s+2\s+times|twice/i.test(lower)) prnDosesPerDay = 2;
      else if (explicitInterval) prnDosesPerDay = Math.floor(24 / explicitInterval);

      return {
        medication: med,
        pattern: 'as-needed',
        isPrn: true,
        isContinuous: false,
        isUnclear: false,
        isActiveOnDay,
        explicitDays,
        intervalHours: explicitInterval,
        dosesPerDay: prnDosesPerDay,
        maxDailyNote,
        doses: [],
        continuousRange: null,
        usesCalculatedTimes: false,
      };
    }

    // Case 3: Continuous daytime sipping (e.g., ORS)
    if (isContinuous) {
      const startHour = anchor;
      const endHour = Math.min(22, anchor + 10);
      const slots = med.slots.length > 0 ? med.slots : (['morning', 'afternoon'] as TimeSlot[]);
      const doses: TimelineDosePoint[] = slots.map((slot, idx) => {
        const hour =
          slot === 'morning'
            ? startHour
            : slot === 'afternoon'
              ? Math.min(endHour, startHour + 5)
              : endHour;
        return {
          id: `${med.id}-sip-${idx}`,
          hour,
          slot,
          checklistKey: `d${dayNumber}__${med.id}_${slot}`,
          isExplicitWrittenTime: false,
        };
      });
      return {
        medication: med,
        pattern: 'continuous',
        isPrn: false,
        isContinuous: true,
        isUnclear: false,
        isActiveOnDay,
        explicitDays,
        intervalHours: endHour - startHour,
        dosesPerDay: 1,
        maxDailyNote,
        doses,
        continuousRange: { startHour, endHour },
        usesCalculatedTimes: true,
      };
    }

    // Case 4: Explicit written clock times in the discharge paper
    if (writtenClockHours.length > 0) {
      const count = writtenClockHours.length;
      const pattern: FrequencyPattern =
        count === 1
          ? 'once-daily'
          : count === 2
            ? 'twice-daily'
            : count === 3
              ? 'three-daily'
              : 'four-daily';
      const interval =
        explicitInterval ??
        (count >= 2
          ? Math.round((writtenClockHours[1] - writtenClockHours[0]) * 10) / 10
          : 24);
      const doses: TimelineDosePoint[] = writtenClockHours.map((hour, idx) => {
        const mappedSlot = med.slots[idx] ?? slotForHour(hour);
        return {
          id: `${med.id}-w-${idx}`,
          hour,
          slot: mappedSlot,
          checklistKey: `d${dayNumber}__${med.id}_${mappedSlot}`,
          isExplicitWrittenTime: true,
        };
      });
      return {
        medication: med,
        pattern,
        isPrn: false,
        isContinuous: false,
        isUnclear: false,
        isActiveOnDay,
        explicitDays,
        intervalHours: interval,
        dosesPerDay: count,
        maxDailyNote,
        doses,
        continuousRange: null,
        usesCalculatedTimes: false,
      };
    }

    // Case 5: Scheduled frequency (Q4H/Q6H/Q8H/Q12H, QID, TID, BID, QD, QHS)
    let pattern: FrequencyPattern = 'once-daily';
    let intervalHours = 24;
    let hours: number[] = [anchor];

    const isQid = /\bqid\b|four\s+times|4\s+times|\bq6h\b/i.test(lower);
    const isTid = /\btid\b|three\s+times|3\s+times|\bq8h\b/i.test(lower) || med.slots.length === 3;
    const isBid = /\bbid\b|twice|\bq12h\b|2\s+times/i.test(lower) || med.slots.length === 2;
    const isBedtime =
      /\bqhs\b|\bhs\b|bedtime|at\s+night/i.test(lower) && !isBid && !isTid && !isQid;
    const isEveningOnly =
      !isBid && !isTid && !isQid && med.slots.length === 1 && med.slots[0] === 'evening';
    const isAfternoonOnly =
      !isBid && !isTid && !isQid && med.slots.length === 1 && med.slots[0] === 'afternoon';

    if (explicitInterval && explicitInterval < 6) {
      pattern = 'every-n-hours';
      intervalHours = explicitInterval;
      const count = Math.min(6, Math.floor(24 / explicitInterval));
      hours = Array.from({ length: count }, (_, i) => (anchor + i * explicitInterval) % 24);
    } else if (isQid) {
      pattern = 'four-daily';
      intervalHours = 6;
      hours = [anchor, (anchor + 6) % 24, (anchor + 12) % 24, (anchor + 18) % 24];
    } else if (isTid) {
      pattern = 'three-daily';
      intervalHours = 8;
      hours = [anchor, (anchor + 8) % 24, (anchor + 16) % 24];
    } else if (isBid) {
      pattern = 'twice-daily';
      intervalHours = 12;
      hours = [anchor, (anchor + 12) % 24];
    } else if (isBedtime) {
      pattern = 'once-daily';
      intervalHours = 24;
      hours = [22];
    } else if (isEveningOnly) {
      pattern = 'once-daily';
      intervalHours = 24;
      hours = [Math.min(22, anchor + 12)];
    } else if (isAfternoonOnly) {
      pattern = 'once-daily';
      intervalHours = 24;
      hours = [Math.min(16, anchor + 5)];
    } else {
      pattern = 'once-daily';
      intervalHours = 24;
      hours = [anchor];
    }

    hours.sort((a, b) => a - b);

    const usedSlots = new Set<TimeSlot>();
    const doses: TimelineDosePoint[] = hours.map((hour, idx) => {
      // Align with the exact slot key used in CarePlanDays so ticking syncs across tabs
      const preferredSlot =
        med.slots[idx] && !usedSlots.has(med.slots[idx])
          ? med.slots[idx]
          : slotForHour(hour);
      const slotAlreadyUsed = usedSlots.has(preferredSlot);
      usedSlots.add(preferredSlot);
      const checklistKey = slotAlreadyUsed
        ? `d${dayNumber}__${med.id}_${preferredSlot}_h${Math.round(hour)}`
        : `d${dayNumber}__${med.id}_${preferredSlot}`;
      return {
        id: `${med.id}-h-${idx}`,
        hour,
        slot: preferredSlot,
        checklistKey,
        isExplicitWrittenTime: false,
      };
    });

    return {
      medication: med,
      pattern,
      isPrn: false,
      isContinuous: false,
      isUnclear: false,
      isActiveOnDay,
      explicitDays,
      intervalHours,
      dosesPerDay: doses.length,
      maxDailyNote,
      doses,
      continuousRange: null,
      usesCalculatedTimes: true,
    };
  });
}
